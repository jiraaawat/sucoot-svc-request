/**
 * Notification fan-out (svc-notify) — แจ้งพนักงานผ่าน LINE เมื่อเรื่องของเขามีความคืบหน้า
 * no-op อัตโนมัติถ้าพนักงานยังไม่ได้เชื่อม LINE หรือยังไม่ตั้ง token (เหมือนเดิม)
 */
import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { LineService } from '../line/line.service';
import { firstName } from '../common/serializers';
import type { RequestItem } from '../common/types';

const KIND_COLOR_N: Record<string, string> = {
  create: '#b45309',
  approve: '#15803d',
  reject: '#b91c1c',
  cancel: '#6b7280',
  edit: '#0050bd',
  progress: '#0050bd',
  resolve: '#15803d',
};

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger('Notify');

  constructor(
    private readonly db: DatabaseService,
    private readonly line: LineService,
  ) {}

  async notifyEmployee(employeeId: string, text: string): Promise<boolean> {
    const emp = await this.db.findEmployee(employeeId);
    if (!emp?.lineUserId) {
      this.logger.log(`[notify:skip — ยังไม่เชื่อม LINE] ${employeeId}: ${text}`);
      return false;
    }
    return this.line.pushMessage(emp.lineUserId, [text]);
  }

  requestStatusText(r: RequestItem, action: string): string {
    const typeLabel = ({ ot: 'คำขอ OT', leave: 'ใบลา', expense: 'ใบเบิก' } as Record<string, string>)[r.type] ?? 'คำขอ';
    return `${typeLabel} ${r.id}: ${action} · ${r.quantity}`;
  }

  /** feed รวมของพนักงาน — ดึงจาก timeline คำขอ+ทิคเก็ตของตัวเอง (port logic เดิม) */
  async feed(employeeId?: string) {
    const emp = await this.db.findEmployee(employeeId);
    if (!emp) return [];
    const [requests, tickets] = await Promise.all([
      this.db.requestsByEmployee(employeeId!),
      this.db.ticketsByEmployee(employeeId!),
    ]);
    const fromRequests = requests.flatMap((r) =>
      (r.timeline ?? []).slice(1).map((e) => ({
        refId: r.id,
        text: `${e.action}${e.by ? ` — ${firstName(e.by)}` : ''}${e.note ? ` · ${e.note}` : ''}`,
        at: e.at,
        kind: e.kind,
      })),
    );
    const fromTickets = tickets.flatMap((tk) =>
      (tk.timeline ?? []).slice(1).map((e) => ({
        refId: tk.id,
        text: `${e.action}${e.by ? ` — ${firstName(e.by)}` : ''}${e.note ? ` · ${e.note}` : ''}`,
        at: e.at,
        kind: e.kind,
      })),
    );
    return [...fromRequests, ...fromTickets]
      .reverse() // timeline เก็บเรียงตามเวลา — reverse ได้ล่าสุดก่อน (ข้อความไทยเทียบ string ไม่ได้)
      .slice(0, 30)
      .map((n) => ({ ...n, color: KIND_COLOR_N[n.kind ?? ''] ?? '#6b7280' }));
  }
}
