/**
 * Serializers — หน้าตาข้อมูลตรง contract ที่ frontend ใช้อยู่ (port จาก src/server.js เดิมเป๊ะ)
 */
import type { RequestItem } from './types';

export const KIND_COLOR: Record<string, string> = {
  create: '#b45309',
  approve: '#15803d',
  reject: '#b91c1c',
  cancel: '#6b7280',
  edit: '#0050bd',
};

export const PENDING = (s: string) => s === 'PENDING_SUPERVISOR' || s === 'PENDING_HR';

export const firstName = (full?: string | null) => (full ? full.split(' ')[0] : full);

export function toHrRequest(r: RequestItem, viewerRole: string) {
  return {
    id: r.id,
    type: r.type,
    requesterName: r.requesterName,
    department: r.department,
    requestDate: r.dateLabel,
    dateISO: r.date,
    detail: r.detail,
    quantity: r.quantity,
    status: r.status,
    submittedAt: r.submittedAt,
    inMyQueue: viewerRole === 'hr' ? r.status === 'PENDING_HR' : r.status === 'PENDING_SUPERVISOR',
    ...(r.attachmentName ? { attachmentName: r.attachmentName } : {}),
    ...(r.breakdown ? { breakdown: r.breakdown } : {}),
    timeline: r.timeline,
  };
}

export function toMyRequest(r: RequestItem, today: string) {
  return {
    id: r.id,
    type: r.type,
    date: r.dateLabel,
    detail: r.detail,
    quantity: r.quantity,
    status: r.status,
    submittedAt: `ยื่น ${r.submittedAt}`,
    // F-06 แบบย่อ: แก้/ยกเลิกได้ขณะยังรอหัวหน้า — TODO(E-12): ตรวจกรอบเวลา 09:00 วันถัดไปจริง
    editable: r.status === 'PENDING_SUPERVISOR',
    // F-07: ลาที่อนุมัติแล้วยกเลิกได้ถ้ายังไม่ถึงวันลา
    cancellableLeave: r.type === 'leave' && r.status === 'APPROVED' && r.date >= today,
    ...(r.rejectReason ? { rejectReason: r.rejectReason } : {}),
    timeline: (r.timeline ?? []).map((e) => ({
      action: `${e.action}${e.by ? ` — ${firstName(e.by)}` : ''}`,
      at: e.at,
      color: KIND_COLOR[e.kind ?? ''] ?? '#6b7280',
    })),
  };
}
