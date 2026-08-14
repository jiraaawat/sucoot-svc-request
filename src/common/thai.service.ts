/**
 * Thai date helpers (Asia/Bangkok) — G-01: ข้อความที่โชว์ผู้ใช้รวมศูนย์
 * port 1:1 จาก src/thai.js เดิม (ห้ามปรับ logic)
 */
import { Injectable } from '@nestjs/common';

const MONTHS_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

const pad = (n: number) => String(n).padStart(2, '0');

@Injectable()
export class ThaiService {
  bkkParts(d: Date = new Date()) {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Bangkok',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    });
    const p = Object.fromEntries(fmt.formatToParts(d).map((x) => [x.type, x.value]));
    return { y: Number(p.year), m: Number(p.month), d: Number(p.day), hh: p.hour, mm: p.minute };
  }

  /** "5 ส.ค. 2569" */
  fmtThaiDate(dateStr: string) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return `${d} ${MONTHS_SHORT[m - 1]} ${y + 543}`;
  }

  /** "5 ส.ค. 21:12" */
  fmtThaiShort(date: Date = new Date()) {
    const p = this.bkkParts(date);
    return `${p.d} ${MONTHS_SHORT[p.m - 1]} ${p.hh}:${p.mm}`;
  }

  /** "5 ส.ค. 2569 21:12" */
  fmtThaiFull(date: Date = new Date()) {
    const p = this.bkkParts(date);
    return `${p.d} ${MONTHS_SHORT[p.m - 1]} ${p.y + 543} ${p.hh}:${p.mm}`;
  }

  /** "2026-08-06" (Asia/Bangkok) */
  todayBkk(date: Date = new Date()) {
    const p = this.bkkParts(date);
    return `${p.y}-${pad(p.m)}-${pad(p.d)}`;
  }
}
