/**
 * DatabaseService — Drizzle + Neon Postgres
 * เขียน/อ่านตรงผ่าน Drizzle (ไม่ load-to-memory + persist ทั้งชุดแบบ store-pg.js เดิม)
 * แต่คง canonical shape เดิม: ตัด key ที่ null/undefined ออกทุกครั้งที่อ่าน (เหมือน clean() เดิม)
 */
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import { asc, desc, eq, like, and, sql } from 'drizzle-orm';
import * as s from './schema';
import { DDL, ALL_TABLES } from './ddl';
import { buildSeed } from './seed';
import { insertSeedData } from './seed-insert';
import type {
  AttendanceEntry, AuditEntry, Employee, RequestItem, Settings, Ticket,
} from '../common/types';

type Db = ReturnType<typeof drizzle>;

/** ตัด key ที่เป็น null/undefined ออก — canonical shape ไม่มี field ว่าง (เหมือน clean() ใน store-pg.js) */
function clean<T extends Record<string, any>>(row: T): T {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(row)) if (v !== null && v !== undefined) out[k] = v;
  return out as T;
}

@Injectable()
export class DatabaseService implements OnModuleInit {
  private readonly logger = new Logger('Database');
  private db?: Db;

  constructor(private readonly config: ConfigService) {}

  get kind(): string {
    // เดิม storeKind() = DATABASE_URL ? "neon" : "json" — version นี้ไม่มี JSON store แล้ว
    return this.config.get<string>('DATABASE_URL') ? 'neon' : 'none';
  }

  async onModuleInit() {
    const url = this.config.get<string>('DATABASE_URL');
    if (!url) {
      this.logger.warn('ไม่ได้ตั้ง DATABASE_URL — ข้าม DB init (route ที่ใช้ DB จะ error, /api/health ยังใช้ได้)');
      return;
    }
    const pool = new Pool({ connectionString: url });
    this.db = drizzle(pool, { schema: s });
    await this.db.execute(sql.raw(DDL));
    const existing = await this.db.select().from(s.employees).limit(1);
    if (existing.length === 0) {
      // ตารางว่าง → seed ชุดเริ่มต้นชุดเดียวกับ store เดิม
      await this.insertSeed(this.db);
    }
    this.logger.log('store: neon (DATABASE_URL)');
  }

  private get d(): Db {
    if (!this.db) throw new Error('ยังไม่ได้เชื่อมต่อ DB — ตั้งค่า DATABASE_URL');
    return this.db;
  }

  /** insert ข้อมูล seed ทั้งชุด (เหมือน insertAll ของ store-pg.js) — q = db หรือ tx */
  private async insertSeed(q: any) {
    await insertSeedData(q);
  }

  /** ล้างทุกตารางแล้ว seed ใหม่ (port จาก resetDb) */
  async resetDb() {
    await this.d.transaction(async (tx) => {
      await tx.execute(sql.raw(`TRUNCATE ${ALL_TABLES.join(', ')} RESTART IDENTITY`));
      await this.insertSeed(tx);
    });
  }

  /* ── counters ── */
  private async bump(name: string, q: any = this.d): Promise<number> {
    const rows = await q
      .update(s.counters)
      .set({ value: sql`${s.counters.value} + 1` })
      .where(eq(s.counters.name, name))
      .returning();
    return rows[0].value;
  }

  async nextRequestId(): Promise<string> {
    return `REQ-${await this.bump('request')}`;
  }

  async nextTicketId(): Promise<string> {
    return `TK-${await this.bump('ticket')}`;
  }

  /* ── employees ── */
  async allEmployees(): Promise<Employee[]> {
    const rows = await this.d.select().from(s.employees);
    return rows.map((e) => clean(e));
  }

  async findEmployee(id?: string): Promise<Employee | undefined> {
    if (!id) return undefined;
    const rows = await this.d.select().from(s.employees).where(eq(s.employees.id, id)).limit(1);
    return rows[0] ? clean(rows[0]) : undefined;
  }

  async findEmployeeByLineId(lineUserId: string): Promise<Employee | null> {
    const rows = await this.d.select().from(s.employees).where(eq(s.employees.lineUserId, lineUserId)).limit(1);
    return rows[0] ? clean(rows[0]) : null;
  }

  async linkLine(employeeId: string, lineUserId: string, displayName: string | null) {
    await this.d
      .update(s.employees)
      .set({ lineUserId, lineDisplayName: displayName ?? null })
      .where(eq(s.employees.id, employeeId));
  }

  /**
   * สร้างพนักงานใหม่ — gen id จาก counters key 'employee' ใน transaction เดียวกับ insert
   * (UPDATE counters ล็อกแถวจนจบ transaction → id ไม่ชนแม้ยิงพร้อมกัน)
   * status เริ่มต้น ACTIVE เสมอ (DEFAULT ของคอลัมน์ — ห้าม client กำหนด)
   */
  async createEmployeeTx(data: {
    name: string;
    department: string;
    role: string;
    managerId?: string | null;
  }): Promise<Employee> {
    return this.d.transaction(async (tx) => {
      // seed เดิมไม่มี counter 'employee' — เริ่มจาก max running number ที่มีอยู่ กัน id ชนข้อมูลเก่า
      await tx.execute(
        sql`INSERT INTO counters (name, value)
            SELECT 'employee', COALESCE(MAX(CAST(SUBSTRING(id FROM 2) AS INTEGER)), 0)
            FROM employees WHERE id ~ '^E[0-9]+$'
            ON CONFLICT (name) DO NOTHING`,
      );
      const id = `E${await this.bump('employee', tx)}`;
      await tx.insert(s.employees).values({
        id,
        name: data.name,
        department: data.department,
        role: data.role,
        managerId: data.managerId ?? null,
      });
      return { id, ...data, status: 'ACTIVE' };
    });
  }

  /** partial update — เฉพาะ key ที่ส่งมาใน patch เท่านั้น (caller กรอง field ที่อนุญาตแล้ว) */
  async updateEmployee(
    id: string,
    patch: Partial<Pick<Employee, 'name' | 'department' | 'role'> & { managerId: string | null }>,
  ) {
    await this.d.update(s.employees).set(patch).where(eq(s.employees.id, id));
  }

  async updateEmployeeStatus(id: string, status: string) {
    await this.d.update(s.employees).set({ status }).where(eq(s.employees.id, id));
  }

  /* ── attendance ── */
  async entriesFor(employeeId: string, dateBkk: string): Promise<AttendanceEntry[]> {
    const rows = await this.d
      .select()
      .from(s.attendanceEntries)
      .where(and(eq(s.attendanceEntries.employeeId, employeeId), eq(s.attendanceEntries.dateBkk, dateBkk)));
    return rows.map((e) => clean(e) as AttendanceEntry);
  }

  async entriesByDateBkk(dateBkk: string): Promise<AttendanceEntry[]> {
    const rows = await this.d.select().from(s.attendanceEntries).where(eq(s.attendanceEntries.dateBkk, dateBkk));
    return rows.map((e) => clean(e) as AttendanceEntry);
  }

  async entriesInMonth(month: string): Promise<AttendanceEntry[]> {
    const rows = await this.d.select().from(s.attendanceEntries).where(like(s.attendanceEntries.dateBkk, `${month}%`));
    return rows.map((e) => clean(e) as AttendanceEntry);
  }

  /**
   * E-08: บันทึก clock พร้อม idempotency — key เดิมไม่สร้างรายการซ้ำ
   * คืน 'dedup' ถ้า key ซ้ำ, 'inserted' ถ้าบันทึกจริง (ทำใน transaction เดียว)
   */
  async clockTx(
    entry: Omit<AttendanceEntry, 'id'>,
    idempotencyKey: string,
  ): Promise<'dedup' | 'inserted'> {
    return this.d.transaction(async (tx) => {
      const hit = await tx
        .select()
        .from(s.attendanceIdempotency)
        .where(eq(s.attendanceIdempotency.key, idempotencyKey))
        .limit(1);
      if (hit.length) return 'dedup';
      await tx.insert(s.attendanceIdempotency).values({ key: idempotencyKey });
      const id = await this.bump('entry', tx);
      await tx.insert(s.attendanceEntries).values({ id, ...entry });
      return 'inserted';
    });
  }

  /* ── requests ── */
  private async selectRequests(where?: any): Promise<RequestItem[]> {
    let q = this.d.select().from(s.requests).orderBy(asc(s.requests.submittedIso)) as any;
    if (where) q = this.d.select().from(s.requests).where(where).orderBy(asc(s.requests.submittedIso));
    const rows = await q;
    return rows.map((r: any) => clean(r) as RequestItem);
  }

  /** เรียงตาม submittedIso เก่า→ใหม่ (เทียบเท่า insertion order ของ store เดิม) — caller ที่ต้องการใหม่→เก่า reverse/sort เอง */
  allRequests(): Promise<RequestItem[]> {
    return this.selectRequests();
  }

  requestsByEmployee(employeeId: string): Promise<RequestItem[]> {
    return this.selectRequests(eq(s.requests.employeeId, employeeId));
  }

  async requestById(id: string): Promise<RequestItem | undefined> {
    const rows = await this.d.select().from(s.requests).where(eq(s.requests.id, id)).limit(1);
    return rows[0] ? (clean(rows[0]) as unknown as RequestItem) : undefined;
  }

  async insertRequest(r: RequestItem) {
    await this.d.insert(s.requests).values(this.requestRow(r));
  }

  async saveRequest(r: RequestItem) {
    const { id, ...rest } = this.requestRow(r);
    await this.d.update(s.requests).set(rest).where(eq(s.requests.id, r.id));
  }

  /** map canonical → row (ใส่ null ให้ field ที่ไม่มี — ป้องกัน undefined หลุดเข้า drizzle) */
  private requestRow(r: RequestItem) {
    return {
      id: r.id,
      type: r.type,
      employeeId: r.employeeId,
      requesterName: r.requesterName,
      department: r.department ?? null,
      date: r.date,
      dateLabel: r.dateLabel ?? null,
      endDate: r.endDate ?? null,
      leaveType: r.leaveType ?? null,
      detail: r.detail ?? null,
      quantity: r.quantity ?? null,
      status: r.status,
      submittedAt: r.submittedAt ?? null,
      submittedIso: r.submittedIso ?? null,
      attachmentName: r.attachmentName ?? null,
      rejectReason: r.rejectReason ?? null,
      breakdown: r.breakdown ?? null,
      timeline: r.timeline ?? null,
    };
  }

  /* ── tickets ── */
  private async selectTickets(where?: any): Promise<Ticket[]> {
    let q = this.d.select().from(s.tickets).orderBy(asc(s.tickets.createdIso)) as any;
    if (where) q = this.d.select().from(s.tickets).where(where).orderBy(asc(s.tickets.createdIso));
    const rows = await q;
    return rows.map((t: any) => clean(t) as Ticket);
  }

  allTickets(): Promise<Ticket[]> {
    return this.selectTickets();
  }

  ticketsByEmployee(employeeId: string): Promise<Ticket[]> {
    return this.selectTickets(eq(s.tickets.employeeId, employeeId));
  }

  async ticketById(id: string): Promise<Ticket | undefined> {
    const rows = await this.d.select().from(s.tickets).where(eq(s.tickets.id, id)).limit(1);
    return rows[0] ? (clean(rows[0]) as unknown as Ticket) : undefined;
  }

  async insertTicket(tk: Ticket) {
    await this.d.insert(s.tickets).values(this.ticketRow(tk));
  }

  async saveTicket(tk: Ticket) {
    const { id, ...rest } = this.ticketRow(tk);
    await this.d.update(s.tickets).set(rest).where(eq(s.tickets.id, tk.id));
  }

  private ticketRow(tk: Ticket) {
    return {
      id: tk.id,
      employeeId: tk.employeeId,
      requesterName: tk.requesterName,
      department: tk.department ?? null,
      category: tk.category,
      title: tk.title,
      detail: tk.detail ?? null,
      urgency: tk.urgency,
      status: tk.status,
      createdAt: tk.createdAt ?? null,
      createdIso: tk.createdIso ?? null,
      timeline: tk.timeline ?? null,
    };
  }

  /* ── config ── */
  async holidays() {
    const rows = await this.d.select().from(s.holidays).orderBy(asc(s.holidays.seq));
    return rows.map(({ seq, ...h }) => clean(h));
  }

  async allowances() {
    const rows = await this.d.select().from(s.allowances).orderBy(asc(s.allowances.seq));
    return rows.map(({ seq, ...a }) => clean(a));
  }

  async otTiers() {
    const rows = await this.d.select().from(s.otTiers).orderBy(asc(s.otTiers.ord));
    return rows.map(({ ord, ...t }) => clean(t));
  }

  async getSettings(): Promise<Settings> {
    const rows = await this.d.select().from(s.settings);
    const set = rows[0];
    // fallback ชุดเดียวกับ store-pg.js ตอนไม่มีแถว settings
    return set
      ? { forceCheckout: set.forceCheckout ?? undefined, editCutoff: set.editCutoff ?? undefined, retroOt: set.retroOt ?? undefined, retroExpense: set.retroExpense ?? undefined }
      : buildSeed().config.settings;
  }

  async saveSettings(next: Settings) {
    await this.d
      .update(s.settings)
      .set({
        forceCheckout: next.forceCheckout ?? null,
        editCutoff: next.editCutoff ?? null,
        retroOt: next.retroOt ?? null,
        retroExpense: next.retroExpense ?? null,
      })
      .where(eq(s.settings.id, 1));
  }

  /* ── audit log ── */
  async auditLog(): Promise<AuditEntry[]> {
    // canonical: ใหม่สุดอยู่หัว → seq มากสุดก่อน
    const rows = await this.d.select().from(s.auditLog).orderBy(desc(s.auditLog.seq));
    return rows.map(({ seq, ...a }) => clean(a));
  }

  async addAudit(entry: AuditEntry) {
    await this.d.insert(s.auditLog).values({
      at: entry.at ?? null,
      field: entry.field ?? null,
      change: entry.change ?? null,
      by: entry.by ?? null,
    });
  }
}
