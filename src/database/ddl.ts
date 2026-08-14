/**
 * DDL สร้างตารางถ้ายังไม่มี — เดิมจาก src/store-pg.js (+ line_user_id/line_display_name)
 * TODO(neon): migration อย่างเป็นทางการผ่าน drizzle-kit แทน DDL ใน init()
 */
export const DDL = `
CREATE TABLE IF NOT EXISTS employees (
  id varchar(20) PRIMARY KEY, name varchar(255) NOT NULL,
  department varchar(100) NOT NULL, role varchar(20) NOT NULL, manager_id varchar(20),
  line_user_id varchar(64), line_display_name varchar(255),
  status varchar(10) NOT NULL DEFAULT 'ACTIVE'
);
ALTER TABLE employees ADD COLUMN IF NOT EXISTS line_user_id varchar(64);
ALTER TABLE employees ADD COLUMN IF NOT EXISTS line_display_name varchar(255);
ALTER TABLE employees ADD COLUMN IF NOT EXISTS status varchar(10) NOT NULL DEFAULT 'ACTIVE';
CREATE TABLE IF NOT EXISTS attendance_entries (
  id integer PRIMARY KEY, employee_id varchar(20) NOT NULL, direction varchar(4) NOT NULL,
  at varchar(40) NOT NULL, date_bkk varchar(10) NOT NULL, source varchar(20) NOT NULL
);
CREATE TABLE IF NOT EXISTS attendance_idempotency ( key varchar(64) PRIMARY KEY );
CREATE TABLE IF NOT EXISTS requests (
  id varchar(20) PRIMARY KEY, type varchar(10) NOT NULL, employee_id varchar(20) NOT NULL,
  requester_name varchar(255) NOT NULL, department varchar(100),
  date varchar(10) NOT NULL, date_label varchar(80), end_date varchar(10), leave_type varchar(40),
  detail text, quantity varchar(40), status varchar(30) NOT NULL,
  submitted_at varchar(40), submitted_iso varchar(40),
  attachment_name varchar(255), reject_reason text,
  breakdown jsonb, timeline jsonb
);
CREATE TABLE IF NOT EXISTS tickets (
  id varchar(20) PRIMARY KEY, employee_id varchar(20) NOT NULL,
  requester_name varchar(255) NOT NULL, department varchar(100),
  category varchar(40) NOT NULL, title varchar(255) NOT NULL, detail text,
  urgency varchar(10) NOT NULL, status varchar(20) NOT NULL,
  created_at_label varchar(40), created_iso varchar(40), timeline jsonb
);
CREATE TABLE IF NOT EXISTS holidays (
  seq serial PRIMARY KEY, date varchar(40), name varchar(255), kind varchar(40), ot_rate varchar(10)
);
CREATE TABLE IF NOT EXISTS allowances (
  seq serial PRIMARY KEY, name varchar(60) NOT NULL,
  default_amount integer NOT NULL, ceiling integer, active boolean NOT NULL
);
CREATE TABLE IF NOT EXISTS ot_tiers (
  ord integer PRIMARY KEY, day varchar(60), duration varchar(60), "window" varchar(60), rate varchar(10)
);
CREATE TABLE IF NOT EXISTS settings (
  id integer PRIMARY KEY, force_checkout varchar(5), edit_cutoff varchar(5),
  retro_ot integer, retro_expense integer
);
CREATE TABLE IF NOT EXISTS audit_log (
  seq serial PRIMARY KEY, at varchar(40), field varchar(100), change varchar(255), "by" varchar(255)
);
CREATE TABLE IF NOT EXISTS counters ( name varchar(20) PRIMARY KEY, value integer NOT NULL );
`;

export const ALL_TABLES = [
  'attendance_entries', 'attendance_idempotency', 'requests', 'tickets',
  'holidays', 'allowances', 'ot_tiers', 'settings', 'audit_log', 'employees', 'counters',
];
