/**
 * Drizzle schema — Neon Postgres
 * port จาก src/db/schema.js เดิม + เพิ่ม line_user_id/line_display_name ที่ employees
 * (schema เดิมไม่มีคอลัมน์นี้ ทำให้ /api/line/link บน Neon หายตอน persist — ตรงนี้เป็นการ fix พฤติกรรมให้ตรง JSON store)
 */
import { pgTable, varchar, text, integer, boolean, jsonb, serial } from 'drizzle-orm/pg-core';

export const employees = pgTable('employees', {
  id: varchar('id', { length: 20 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  department: varchar('department', { length: 100 }).notNull(),
  role: varchar('role', { length: 20 }).notNull(),
  managerId: varchar('manager_id', { length: 20 }),
  lineUserId: varchar('line_user_id', { length: 64 }),
  lineDisplayName: varchar('line_display_name', { length: 255 }),
  // ACTIVE | INACTIVE (soft disable — เก็บ varchar ตามสไตล์เดิม ไม่ใช้ enum ของ PG)
  status: varchar('status', { length: 10 }).notNull().default('ACTIVE'),
});

export const attendanceEntries = pgTable('attendance_entries', {
  id: integer('id').primaryKey(),
  employeeId: varchar('employee_id', { length: 20 }).notNull(),
  direction: varchar('direction', { length: 4 }).notNull(),
  at: varchar('at', { length: 40 }).notNull(), // ISO string — เวลาคำนวณฝั่ง app (Asia/Bangkok)
  dateBkk: varchar('date_bkk', { length: 10 }).notNull(),
  source: varchar('source', { length: 20 }).notNull(),
});

export const attendanceIdempotency = pgTable('attendance_idempotency', {
  key: varchar('key', { length: 64 }).primaryKey(),
});

export const requests = pgTable('requests', {
  id: varchar('id', { length: 20 }).primaryKey(),
  type: varchar('type', { length: 10 }).notNull(),
  employeeId: varchar('employee_id', { length: 20 }).notNull(),
  requesterName: varchar('requester_name', { length: 255 }).notNull(),
  department: varchar('department', { length: 100 }),
  date: varchar('date', { length: 10 }).notNull(),
  dateLabel: varchar('date_label', { length: 80 }),
  endDate: varchar('end_date', { length: 10 }),
  leaveType: varchar('leave_type', { length: 40 }),
  detail: text('detail'),
  quantity: varchar('quantity', { length: 40 }),
  status: varchar('status', { length: 30 }).notNull(),
  submittedAt: varchar('submitted_at', { length: 40 }),
  submittedIso: varchar('submitted_iso', { length: 40 }),
  attachmentName: varchar('attachment_name', { length: 255 }),
  rejectReason: text('reject_reason'),
  breakdown: jsonb('breakdown'),
  timeline: jsonb('timeline'),
});

export const tickets = pgTable('tickets', {
  id: varchar('id', { length: 20 }).primaryKey(),
  employeeId: varchar('employee_id', { length: 20 }).notNull(),
  requesterName: varchar('requester_name', { length: 255 }).notNull(),
  department: varchar('department', { length: 100 }),
  category: varchar('category', { length: 40 }).notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  detail: text('detail'),
  urgency: varchar('urgency', { length: 10 }).notNull(),
  status: varchar('status', { length: 20 }).notNull(),
  createdAt: varchar('created_at_label', { length: 40 }),
  createdIso: varchar('created_iso', { length: 40 }),
  timeline: jsonb('timeline'),
});

export const holidays = pgTable('holidays', {
  seq: serial('seq').primaryKey(),
  date: varchar('date', { length: 40 }),
  name: varchar('name', { length: 255 }),
  kind: varchar('kind', { length: 40 }),
  otRate: varchar('ot_rate', { length: 10 }),
});

export const allowances = pgTable('allowances', {
  seq: serial('seq').primaryKey(),
  name: varchar('name', { length: 60 }).notNull(),
  defaultAmount: integer('default_amount').notNull(),
  ceiling: integer('ceiling'),
  active: boolean('active').notNull(),
});

export const otTiers = pgTable('ot_tiers', {
  ord: integer('ord').primaryKey(),
  day: varchar('day', { length: 60 }),
  duration: varchar('duration', { length: 60 }),
  window: varchar('window', { length: 60 }),
  rate: varchar('rate', { length: 10 }),
});

export const settings = pgTable('settings', {
  id: integer('id').primaryKey(),
  forceCheckout: varchar('force_checkout', { length: 5 }),
  editCutoff: varchar('edit_cutoff', { length: 5 }),
  retroOt: integer('retro_ot'),
  retroExpense: integer('retro_expense'),
});

export const auditLog = pgTable('audit_log', {
  seq: serial('seq').primaryKey(),
  at: varchar('at', { length: 40 }),
  field: varchar('field', { length: 100 }),
  change: varchar('change', { length: 255 }),
  by: varchar('by', { length: 255 }),
});

export const counters = pgTable('counters', {
  name: varchar('name', { length: 20 }).primaryKey(),
  value: integer('value').notNull(),
});
