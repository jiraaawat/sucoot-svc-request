/**
 * Canonical shapes — โครงเดียวกับ store เดิม (JSON store / store-pg clean())
 * field ที่ไม่มีค่าจะ "ไม่มี key" ไม่ใช่ null (store เดิมตัด null/undefined ออกตอน load)
 */

export interface TimelineEvent {
  action: string;
  by?: string;
  at: string;
  note?: string;
  kind?: string;
}

export interface Employee {
  id: string;
  name: string;
  department: string;
  role: string;
  managerId?: string | null;
  lineUserId?: string;
  lineDisplayName?: string | null;
  status?: string;
}

export interface AttendanceEntry {
  id: number;
  employeeId: string;
  direction: 'IN' | 'OUT';
  at: string; // ISO string
  dateBkk: string; // YYYY-MM-DD (Asia/Bangkok)
  source: string;
}

export interface RequestItem {
  id: string;
  type: 'ot' | 'leave' | 'expense';
  employeeId: string;
  requesterName: string;
  department?: string;
  date: string;
  dateLabel?: string;
  endDate?: string;
  leaveType?: string;
  detail?: string;
  quantity?: string;
  status: string;
  submittedAt?: string;
  submittedIso?: string;
  attachmentName?: string;
  rejectReason?: string;
  breakdown?: Array<{ label: string; hours?: string; value: string }>;
  timeline?: TimelineEvent[];
}

export interface Ticket {
  id: string;
  employeeId: string;
  requesterName: string;
  department?: string;
  category: string;
  title: string;
  detail?: string;
  urgency: string;
  status: string;
  createdAt?: string;
  createdIso?: string;
  timeline?: TimelineEvent[];
}

export interface Holiday {
  date?: string;
  name?: string;
  kind?: string;
  otRate?: string;
}

export interface Allowance {
  name: string;
  defaultAmount: number;
  ceiling?: number | null;
  active: boolean;
}

export interface OtTier {
  day?: string;
  duration?: string;
  window?: string;
  rate?: string;
}

export interface Settings {
  forceCheckout?: string;
  editCutoff?: string;
  retroOt?: number;
  retroExpense?: number;
}

export interface AuditEntry {
  at?: string;
  field?: string;
  change?: string;
  by?: string;
}
