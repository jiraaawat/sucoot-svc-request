/**
 * Requests (F-03..F-08) — port logic จาก server.js เดิมทุกประการ (ห้ามปรับ logic)
 */
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { ThaiService } from '../common/thai.service';
import { OtEngineService } from '../common/ot-engine.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PENDING, toHrRequest, toMyRequest } from '../common/serializers';
import type { RequestItem } from '../common/types';
import { CreateRequestDto } from './dto/create-request.dto';
import { ApproveRequestDto, CancelRequestDto, RejectRequestDto } from './dto/request-action.dto';

@Injectable()
export class RequestsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly thai: ThaiService,
    private readonly ot: OtEngineService,
    private readonly notify: NotificationsService,
  ) {}

  async list(employeeId?: string, viewer?: string) {
    if (employeeId) {
      const rows = await this.db.requestsByEmployee(employeeId);
      return rows
        .sort((a, b) => (b.submittedIso ?? '').localeCompare(a.submittedIso ?? ''))
        .map((r) => toMyRequest(r, this.thai.todayBkk()));
    }
    // admin console: viewer=hr (default) — inMyQueue คำนวณตามบทบาท
    const rows = await this.db.allRequests();
    return rows
      .sort((a, b) => (b.submittedIso ?? '').localeCompare(a.submittedIso ?? ''))
      .map((r) => toHrRequest(r, viewer === 'supervisor' ? 'supervisor' : 'hr'));
  }

  async create(b: CreateRequestDto) {
    const emp = await this.db.findEmployee(b?.employeeId);
    if (!emp) throw new NotFoundException({ error: 'ไม่พบพนักงาน' });
    if (!['ot', 'leave', 'expense'].includes(b.type ?? '')) {
      throw new BadRequestException({ error: 'type ต้องเป็น ot/leave/expense' });
    }
    if (!b.date || !/^\d{4}-\d{2}-\d{2}$/.test(b.date)) {
      throw new BadRequestException({ error: 'date ต้องเป็น YYYY-MM-DD' });
    }

    const now = new Date();
    const base: RequestItem = {
      id: await this.db.nextRequestId(),
      type: b.type,
      employeeId: emp.id,
      requesterName: emp.name,
      department: emp.department,
      date: b.date,
      dateLabel: this.thai.fmtThaiDate(b.date),
      status: 'PENDING_SUPERVISOR',
      submittedAt: this.thai.fmtThaiShort(now),
      submittedIso: now.toISOString(),
      timeline: [{ action: 'สร้างคำขอ', by: emp.name, at: this.thai.fmtThaiFull(now), kind: 'create' }],
    };

    if (b.type === 'ot') {
      const startMin = Number(b.startMin);
      const endMin = Number(b.endMin);
      if (!Number.isFinite(startMin) || !Number.isFinite(endMin) || startMin === endMin) {
        throw new BadRequestException({ error: 'เวลาเริ่ม/สิ้นสุดไม่ถูกต้อง' });
      }
      const result = this.ot.computeOt(startMin, endMin, 'work'); // TODO(svc-config): เลือก dayType จากวันหยุดจริง (E-09 snapshot)
      base.breakdown = result.segments.map((s) => ({
        label: `${this.ot.fmtMin(s.startMin)}–${this.ot.fmtMin(s.endMin)}`,
        hours: `${s.hours.toFixed(1)} ชม.`,
        value: `${s.rate}x`,
      }));
      base.quantity = `${result.totalHours.toFixed(1)} ชม.`;
      base.detail = `${this.ot.fmtMin(startMin)}–${this.ot.fmtMin(endMin)} น.${result.overnight ? ' (ข้ามคืน)' : ''} · ${b.reason || '-'}`;
    } else if (b.type === 'leave') {
      const endDate = b.endDate || b.date;
      const days = Math.max(1, Math.round((new Date(endDate).getTime() - new Date(b.date).getTime()) / 86400000) + 1);
      base.endDate = endDate;
      base.leaveType = b.leaveType || 'ลา';
      if (endDate !== b.date) base.dateLabel = `${this.thai.fmtThaiDate(b.date)}–${this.thai.fmtThaiDate(endDate)}`;
      base.quantity = `${days} วัน`;
      base.detail = `${b.leaveType || 'ลา'} ${b.span || 'เต็มวัน'}${b.attachmentName ? ` · แนบ ${b.attachmentName}` : ''}`;
      if (b.attachmentName) base.attachmentName = b.attachmentName;
      if (b.reason) base.detail += ` · ${b.reason}`;
    } else {
      const items = Array.isArray(b.items) ? b.items.filter((x) => x && Number(x.amount) > 0) : [];
      const total = items.reduce((s, x) => s + Number(x.amount), 0);
      if (items.length === 0 || total <= 0) {
        throw new BadRequestException({ error: 'ยอดเบิกต้องมากกว่า 0 (F-05)' });
      }
      base.breakdown = items.map((x) => ({ label: x.type, value: `${Number(x.amount).toLocaleString('th-TH')} บาท` }));
      base.quantity = `${total.toLocaleString('th-TH')} บาท`;
      base.detail = `เบิก ${items.length} รายการ${b.job ? ` · ${b.job}` : ''}`;
    }

    await this.db.insertRequest(base);
    return toMyRequest(base, this.thai.todayBkk());
  }

  private async findRequest(id: string): Promise<RequestItem> {
    const r = await this.db.requestById(id);
    if (!r) throw new NotFoundException({ error: 'ไม่พบคำขอ' });
    return r;
  }

  async approve(id: string, body: ApproveRequestDto) {
    const r = await this.findRequest(id);
    const { role = 'hr', actorName = 'มานะ บริหาร' } = body ?? {};
    if (!PENDING(r.status)) throw new ConflictException({ error: `คำขออยู่สถานะ ${r.status} อนุมัติไม่ได้` });
    if (role === 'hr' && r.status !== 'PENDING_HR') throw new ConflictException({ error: 'คำขอยังไม่ถึงขั้น HR' });

    r.status = r.status === 'PENDING_SUPERVISOR' ? 'PENDING_HR' : 'APPROVED';
    (r.timeline ??= []).push({
      action: r.status === 'APPROVED' ? 'อนุมัติโดย HR' : 'อนุมัติโดยหัวหน้า',
      by: actorName,
      at: this.thai.fmtThaiFull(),
      kind: 'approve',
    });
    await this.db.saveRequest(r);
    void this.notify.notifyEmployee(
      r.employeeId,
      this.notify.requestStatusText(r, r.status === 'APPROVED' ? 'อนุมัติแล้ว ✅' : 'หัวหน้าอนุมัติแล้ว — รอ HR ขั้นสุดท้าย'),
    );
    return toHrRequest(r, 'hr');
  }

  async reject(id: string, body: RejectRequestDto) {
    const r = await this.findRequest(id);
    const { reason, role = 'hr', actorName = 'มานะ บริหาร' } = body ?? {};
    if (!reason || !String(reason).trim()) throw new BadRequestException({ error: 'ปฏิเสธต้องระบุเหตุผล (F-08)' });
    if (!PENDING(r.status)) throw new ConflictException({ error: `คำขออยู่สถานะ ${r.status} ปฏิเสธไม่ได้` });

    r.status = 'REJECTED';
    r.rejectReason = String(reason).trim();
    (r.timeline ??= []).push({
      action: role === 'hr' ? 'ปฏิเสธโดย HR' : 'ปฏิเสธโดยหัวหน้า',
      by: actorName,
      at: this.thai.fmtThaiFull(),
      note: r.rejectReason,
      kind: 'reject',
    });
    await this.db.saveRequest(r);
    void this.notify.notifyEmployee(r.employeeId, this.notify.requestStatusText(r, `ไม่อนุมัติ ❌ — ${r.rejectReason}`));
    return toHrRequest(r, 'hr');
  }

  async cancel(id: string, body: CancelRequestDto) {
    const r = await this.findRequest(id);
    const { employeeId } = body ?? {};
    if (r.employeeId !== employeeId) throw new ForbiddenException({ error: 'ยกเลิกได้เฉพาะเจ้าของคำขอ' });

    const afterApproval = r.status === 'APPROVED' && r.type === 'leave' && r.date >= this.thai.todayBkk();
    if (!PENDING(r.status) && !afterApproval) {
      throw new ConflictException({ error: `คำขออยู่สถานะ ${r.status} ยกเลิกไม่ได้` });
    }
    r.status = 'CANCELLED';
    (r.timeline ??= []).push({
      action: afterApproval ? 'ยกเลิกการลาหลังอนุมัติ' : 'ยกเลิกคำขอ',
      by: r.requesterName,
      at: this.thai.fmtThaiFull(),
      kind: 'cancel',
    });
    await this.db.saveRequest(r);
    void this.notify.notifyEmployee(
      r.employeeId,
      this.notify.requestStatusText(r, afterApproval ? 'ยกเลิกการลาแล้ว (หลังอนุมัติ)' : 'ยกเลิกคำขอแล้ว'),
    );
    return toMyRequest(r, this.thai.todayBkk());
  }
}
