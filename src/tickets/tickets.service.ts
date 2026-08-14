/**
 * Tickets (F-13: แจ้งซ่อม/เบิกอุปกรณ์) — port logic จาก server.js เดิมทุกประการ
 */
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { ThaiService } from '../common/thai.service';
import { NotificationsService } from '../notifications/notifications.service';
import type { Ticket } from '../common/types';
import { CreateTicketDto, UpdateTicketStatusDto } from './dto/ticket.dto';

export const TICKET_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
export const TICKET_CATEGORIES = ['แจ้งซ่อม', 'เบิกอุปกรณ์', 'อื่น ๆ'];

@Injectable()
export class TicketsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly thai: ThaiService,
    private readonly notify: NotificationsService,
  ) {}

  async list(employeeId?: string) {
    const list = employeeId ? await this.db.ticketsByEmployee(employeeId) : await this.db.allTickets();
    return list.sort((a, b) => (b.createdIso ?? '').localeCompare(a.createdIso ?? ''));
  }

  async create(b: CreateTicketDto) {
    const emp = await this.db.findEmployee(b?.employeeId);
    if (!emp) throw new NotFoundException({ error: 'ไม่พบพนักงาน' });
    if (!TICKET_CATEGORIES.includes(b.category ?? '')) {
      throw new BadRequestException({ error: 'category ไม่ถูกต้อง' });
    }
    if (!b.title || !String(b.title).trim()) throw new BadRequestException({ error: 'ต้องระบุหัวข้อ' });

    const now = new Date();
    const tk: Ticket = {
      id: await this.db.nextTicketId(),
      employeeId: emp.id,
      requesterName: emp.name,
      department: emp.department,
      category: b.category!,
      title: String(b.title).trim(),
      detail: String(b.detail ?? '').trim(),
      urgency: b.urgency === 'ด่วน' ? 'ด่วน' : 'ปกติ',
      status: 'OPEN',
      createdAt: this.thai.fmtThaiShort(now),
      createdIso: now.toISOString(),
      timeline: [{ action: 'เปิดทิคเก็ต', by: emp.name, at: this.thai.fmtThaiFull(now), kind: 'create' }],
    };
    await this.db.insertTicket(tk);
    if (tk.urgency === 'ด่วน') {
      // ทิคเก็ตด่วน → แจ้ง HR ทุกคนที่เชื่อม LINE ไว้
      const employees = await this.db.allEmployees();
      for (const hr of employees.filter((e) => e.role === 'hr')) {
        void this.notify.notifyEmployee(hr.id, `ทิคเก็ตด่วน ${tk.id}: ${tk.title} — แจ้งโดย ${emp.name} (${emp.department})`);
      }
    }
    return tk;
  }

  async updateStatus(id: string, body: UpdateTicketStatusDto) {
    const tk = await this.db.ticketById(id);
    if (!tk) throw new NotFoundException({ error: 'ไม่พบทิคเก็ต' });
    const { status, actorName = 'มานะ บริหาร', note } = body ?? {};
    if (!TICKET_STATUSES.includes(status ?? '')) throw new BadRequestException({ error: 'status ไม่ถูกต้อง' });
    if (tk.status === 'CLOSED') throw new ConflictException({ error: 'ทิคเก็ตปิดแล้ว แก้ไขไม่ได้' });

    const ACTION: Record<string, string> = {
      IN_PROGRESS: 'รับเรื่องแล้ว',
      RESOLVED: 'ดำเนินการเสร็จสิ้น',
      CLOSED: 'ปิดทิคเก็ต',
      OPEN: 'เปิดทิคเก็ตอีกครั้ง',
    };
    const KIND: Record<string, string> = { IN_PROGRESS: 'progress', RESOLVED: 'resolve', CLOSED: 'cancel', OPEN: 'create' };
    tk.status = status!;
    (tk.timeline ??= []).push({
      action: ACTION[status!],
      by: actorName,
      at: this.thai.fmtThaiFull(),
      ...(note ? { note } : {}),
      kind: KIND[status!],
    });
    await this.db.saveTicket(tk);
    void this.notify.notifyEmployee(
      tk.employeeId,
      `ทิคเก็ต ${tk.id} (${tk.title}): ${ACTION[status!]}${note ? ` — ${note}` : ''}`,
    );
    return tk;
  }
}
