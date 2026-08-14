/**
 * Admin (reports / audit-log / dashboard) — port logic จาก server.js เดิมทุกประการ
 */
import { Controller, Get, Query } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { ThaiService } from '../common/thai.service';
import { PENDING, toHrRequest } from '../common/serializers';

const num = (s: any) => {
  const m = String(s).replace(/,/g, '').match(/\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : 0;
};

@Controller('api/admin')
export class AdminController {
  constructor(
    private readonly db: DatabaseService,
    private readonly thai: ThaiService,
  ) {}

  /* ── reports (admin) ── */
  @Get('reports')
  async reports(@Query('month') monthQuery?: string) {
    const month = /^\d{4}-\d{2}$/.test(monthQuery ?? '') ? monthQuery! : this.thai.todayBkk().slice(0, 7);
    const [employees, requests, tickets, attEntries] = await Promise.all([
      this.db.allEmployees(),
      this.db.allRequests(),
      this.db.allTickets(),
      this.db.entriesInMonth(month),
    ]);
    const inMonth = (r: { date: string }) => r.date.startsWith(month);
    const approved = requests.filter((r) => r.status === 'APPROVED' && inMonth(r));
    const nameOf = (id: string) => employees.find((e) => e.id === id)?.name ?? id;
    const deptOf = (id: string) => employees.find((e) => e.id === id)?.department ?? '-';

    // OT รายคน (อนุมัติแล้ว)
    const otByEmp: Record<string, number> = {};
    for (const r of approved.filter((r) => r.type === 'ot')) {
      otByEmp[r.employeeId] = (otByEmp[r.employeeId] ?? 0) + num(r.quantity);
    }
    const otRows = Object.entries(otByEmp)
      .map(([id, hours]) => ({ name: nameOf(id), department: deptOf(id), hours: Number(hours.toFixed(1)) }))
      .sort((a, b) => b.hours - a.hours);

    // เบิก รายประเภท (อนุมัติแล้ว) — แตกจาก breakdown ของแต่ละใบ
    const expByType: Record<string, number> = {};
    let expTotal = 0;
    let expCount = 0;
    for (const r of approved.filter((r) => r.type === 'expense')) {
      expCount += 1;
      expTotal += num(r.quantity);
      for (const row of r.breakdown ?? []) expByType[row.label] = (expByType[row.label] ?? 0) + num(row.value);
    }
    const expenseRows = Object.entries(expByType).map(([type, baht]) => ({ type, baht })).sort((a, b) => b.baht - a.baht);

    // ลา รายประเภท (อนุมัติแล้ว)
    const leaveByType: Record<string, number> = {};
    for (const r of approved.filter((r) => r.type === 'leave')) {
      const kind = r.leaveType ?? String(r.detail).split(' ')[0];
      leaveByType[kind] = (leaveByType[kind] ?? 0) + Math.max(1, num(r.quantity));
    }
    const leaveRows = Object.entries(leaveByType).map(([type, days]) => ({ type, days })).sort((a, b) => b.days - a.days);

    // การมาทำงานเดือนนี้ — นับวันที่มีเข้างานต่อคน
    const attByEmp: Record<string, Set<string>> = {};
    for (const e of attEntries.filter((e) => e.direction === 'IN')) {
      attByEmp[e.employeeId] = attByEmp[e.employeeId] ?? new Set();
      attByEmp[e.employeeId].add(e.dateBkk ?? e.at.slice(0, 10));
    }
    const attendanceRows = Object.entries(attByEmp)
      .map(([id, days]) => ({ name: nameOf(id), department: deptOf(id), days: days.size }))
      .sort((a, b) => b.days - a.days);

    return {
      month,
      ot: { rows: otRows, totalHours: Number(otRows.reduce((s, r) => s + r.hours, 0).toFixed(1)) },
      expense: { rows: expenseRows, totalBaht: expTotal, count: expCount },
      leave: { rows: leaveRows, totalDays: leaveRows.reduce((s, r) => s + r.days, 0) },
      attendance: { rows: attendanceRows },
      pendingCount: requests.filter((r) => PENDING(r.status)).length,
      openTicketCount: tickets.filter((tk) => tk.status === 'OPEN' || tk.status === 'IN_PROGRESS').length,
    };
  }

  @Get('audit-log')
  auditLog() {
    return this.db.auditLog();
  }

  /* ── admin dashboard ── */
  @Get('dashboard')
  async dashboard() {
    const today = this.thai.todayBkk();
    const month = today.slice(0, 7);
    const [employees, requests, todayEntries] = await Promise.all([
      this.db.allEmployees(),
      this.db.allRequests(),
      this.db.entriesByDateBkk(today),
    ]);
    const staff = employees.filter((e) => e.role === 'employee' || e.role === 'supervisor');

    const present = new Set(
      todayEntries.filter((e) => e.direction === 'IN').map((e) => e.employeeId),
    ).size;

    const pending = requests.filter((r) => PENDING(r.status));
    const otMonth = requests
      .filter((r) => r.type === 'ot' && r.date.startsWith(month) && r.status !== 'REJECTED' && r.status !== 'CANCELLED')
      .reduce((s, r) => s + num(r.quantity), 0);
    const expenseMonth = requests
      .filter((r) => r.type === 'expense' && r.date.startsWith(month) && r.status === 'APPROVED')
      .reduce((s, r) => s + num(r.quantity), 0);
    const expenseMonthCount = requests.filter(
      (r) => r.type === 'expense' && r.date.startsWith(month) && r.status === 'APPROVED',
    ).length;

    const queue = pending
      .slice()
      .sort((a, b) => (b.submittedIso ?? '').localeCompare(a.submittedIso ?? ''))
      .slice(0, 4)
      .map((r) => toHrRequest(r, 'hr'));

    const activity = requests
      .flatMap((r) => (r.timeline ?? []).map((e) => ({ ...e })))
      .reverse() // requests เรียงตามเวลาสร้าง → reverse ได้ล่าสุดก่อน (fmtThaiFull เทียบ string ไม่ได้)
      .slice(0, 8)
      .map((e) => ({ at: e.at.split(' ').slice(-1)[0], event: e.action, by: e.by ?? 'ระบบ', note: e.note ?? '' }));

    return {
      kpis: {
        presentToday: present,
        totalEmployees: staff.length,
        pendingCount: pending.length,
        pendingBreakdown: {
          ot: pending.filter((r) => r.type === 'ot').length,
          leave: pending.filter((r) => r.type === 'leave').length,
          expense: pending.filter((r) => r.type === 'expense').length,
        },
        otMonthHours: otMonth.toFixed(1),
        expenseMonthBaht: expenseMonth,
        expenseMonthCount,
      },
      queue,
      activity,
    };
  }
}
