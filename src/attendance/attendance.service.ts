/**
 * Attendance (F-01) — port logic จาก server.js เดิมทุกประการ
 */
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { ThaiService } from '../common/thai.service';
import type { AttendanceEntry } from '../common/types';
import { ClockDto } from './dto/clock.dto';

@Injectable()
export class AttendanceService {
  constructor(
    private readonly db: DatabaseService,
    private readonly thai: ThaiService,
  ) {}

  private hm(iso: string) {
    const d = new Date(iso);
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).format(d);
  }

  private async todayState(employeeId: string) {
    const today = this.thai.todayBkk();
    const entries = (await this.db.entriesFor(employeeId, today)).sort((a, b) => a.at.localeCompare(b.at));

    let working = false;
    let firstIn: string | null = null;
    let lastOut: string | null = null;
    let openIn: string | null = null;
    let totalMin = 0;
    let curIn: string | null = null;
    for (const e of entries) {
      if (e.direction === 'IN') {
        if (!firstIn) firstIn = this.hm(e.at);
        curIn = e.at;
        working = true;
        openIn = this.hm(e.at);
      } else {
        lastOut = this.hm(e.at);
        if (curIn) totalMin += (new Date(e.at).getTime() - new Date(curIn).getTime()) / 60000;
        curIn = null;
        working = false;
        openIn = null;
      }
    }
    if (working && curIn) totalMin += (Date.now() - new Date(curIn).getTime()) / 60000;
    return {
      working,
      firstIn,
      lastOut,
      openIn,
      totalHours: totalMin > 0 ? (totalMin / 60).toFixed(1) : null,
      entries: entries.map((e) => ({ direction: e.direction, at: this.hm(e.at), source: e.source })),
    };
  }

  async today(employeeId?: string) {
    const emp = await this.db.findEmployee(employeeId);
    if (!emp) return { working: false, firstIn: null, lastOut: null, openIn: null, totalHours: null, entries: [] };
    return this.todayState(employeeId!);
  }

  async clock(body: ClockDto) {
    const { employeeId, direction, idempotencyKey } = body ?? {};
    const emp = await this.db.findEmployee(employeeId);
    if (!emp) throw new NotFoundException({ error: 'ไม่พบพนักงาน' });
    if (!['IN', 'OUT'].includes(direction ?? '')) {
      throw new BadRequestException({ error: 'direction ต้องเป็น IN หรือ OUT' });
    }
    if (!idempotencyKey) throw new BadRequestException({ error: 'ต้องส่ง idempotencyKey (E-08)' });

    // E-08: กดซ้ำ/เน็ตหลุดแล้ว retry — key เดิมไม่สร้างรายการซ้ำ
    const entry: Omit<AttendanceEntry, 'id'> = {
      employeeId: emp.id,
      direction: direction as 'IN' | 'OUT',
      at: new Date().toISOString(),
      dateBkk: this.thai.todayBkk(),
      source: 'MANUAL',
    };
    const result = await this.db.clockTx(entry, idempotencyKey);
    if (result === 'dedup') {
      return { ...(await this.todayState(emp.id)), deduplicated: true };
    }
    return this.todayState(emp.id);
  }
}
