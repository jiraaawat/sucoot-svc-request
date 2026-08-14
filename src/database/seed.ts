/**
 * Seed data — port 1:1 จาก src/seed.js เดิม (mirror ตัวอย่างจาก frontend mock)
 */
export function buildSeed() {
  return {
    counters: { request: 2518, entry: 0, ticket: 102 },

    employees: [
      { id: 'E1001', name: 'สมชาย ใจดี', department: 'ช่างติดตั้ง', role: 'employee', managerId: 'E9001' },
      { id: 'E1002', name: 'วรรณา ศรีสุข', department: 'คลังสินค้า', role: 'employee', managerId: 'E9002' },
      { id: 'E1003', name: 'อรทัย พูนสุข', department: 'ฝ่ายขาย', role: 'employee', managerId: 'E9003' },
      { id: 'E1004', name: 'ประเสริฐ มากมี', department: 'ช่างติดตั้ง', role: 'employee', managerId: 'E9001' },
      { id: 'E1005', name: 'มนตรี แก้วตา', department: 'ขับรถ', role: 'employee', managerId: 'E9001' },
      { id: 'E1006', name: 'จารุวรรณ ทองดี', department: 'ผลิต', role: 'employee', managerId: 'E9004' },
      { id: 'E1007', name: 'ธนกร ชื่นบาน', department: 'ช่างติดตั้ง', role: 'employee', managerId: 'E9001' },
      { id: 'E9001', name: 'วิเชียร หัวหน้าช่าง', department: 'ช่างติดตั้ง', role: 'supervisor', managerId: null },
      { id: 'E9002', name: 'ประภาพร หัวหน้าคลัง', department: 'คลังสินค้า', role: 'supervisor', managerId: null },
      { id: 'E9003', name: 'กิตติ ผจก.ขาย', department: 'ฝ่ายขาย', role: 'supervisor', managerId: null },
      { id: 'E9004', name: 'สุรีย์ หัวหน้าผลิต', department: 'ผลิต', role: 'supervisor', managerId: null },
      { id: 'E0001', name: 'มานะ บริหาร', department: 'HR', role: 'hr', managerId: null },
    ],

    requests: [
      {
        id: 'REQ-2518', type: 'ot', employeeId: 'E1001', requesterName: 'สมชาย ใจดี', department: 'ช่างติดตั้ง',
        date: '2026-08-04', dateLabel: '4 ส.ค. 2569',
        detail: '18:00–21:00 น. · ประกอบตู้ควบคุมไซต์บางนา', quantity: '3.0 ชม.',
        status: 'PENDING_HR', submittedAt: '4 ส.ค. 21:12', submittedIso: '2026-08-04T21:12:00+07:00',
        breakdown: [
          { label: '18:00–20:00', hours: '2.0 ชม.', value: '1.5x' },
          { label: '20:00–21:00', hours: '1.0 ชม.', value: '2.0x' },
        ],
        timeline: [
          { action: 'สร้างคำขอ', by: 'สมชาย ใจดี', at: '4 ส.ค. 2569 21:12', kind: 'create' },
          { action: 'อนุมัติโดยหัวหน้า', by: 'วิเชียร หัวหน้าช่าง', at: '5 ส.ค. 2569 08:40', note: 'งานด่วนลูกค้ารอรับมอบ', kind: 'approve' },
        ],
      },
      {
        id: 'REQ-2517', type: 'leave', employeeId: 'E1002', requesterName: 'วรรณา ศรีสุข', department: 'คลังสินค้า',
        date: '2026-08-07', dateLabel: '7 ส.ค. 2569',
        detail: 'ลาป่วย เต็มวัน', quantity: '1 วัน',
        status: 'PENDING_HR', submittedAt: '5 ส.ค. 10:05', submittedIso: '2026-08-05T10:05:00+07:00',
        attachmentName: 'ใบรับรองแพทย์.pdf',
        timeline: [
          { action: 'สร้างคำขอ', by: 'วรรณา ศรีสุข', at: '5 ส.ค. 2569 10:05', kind: 'create' },
          { action: 'อนุมัติโดยหัวหน้า', by: 'ประภาพร หัวหน้าคลัง', at: '5 ส.ค. 2569 11:20', kind: 'approve' },
        ],
      },
      {
        id: 'REQ-2516', type: 'ot', employeeId: 'E1004', requesterName: 'ประเสริฐ มากมี', department: 'ช่างติดตั้ง',
        date: '2026-08-05', dateLabel: '5 ส.ค. 2569',
        detail: '22:00–02:00 น. (ข้ามคืน) · ซ่อมระบบไฟด่วน', quantity: '4.0 ชม.',
        status: 'PENDING_SUPERVISOR', submittedAt: '5 ส.ค. 22:31', submittedIso: '2026-08-05T22:31:00+07:00',
        breakdown: [
          { label: '22:00–00:00', hours: '2.0 ชม.', value: '2.0x' },
          { label: '00:00–02:00', hours: '2.0 ชม.', value: '2.0x' },
        ],
        timeline: [
          { action: 'สร้างคำขอ', by: 'ประเสริฐ มากมี', at: '5 ส.ค. 2569 22:31', kind: 'create' },
        ],
      },
      {
        id: 'REQ-2515', type: 'expense', employeeId: 'E1003', requesterName: 'อรทัย พูนสุข', department: 'ฝ่ายขาย',
        date: '2026-08-03', dateLabel: '3 ส.ค. 2569',
        detail: 'เบิก 3 รายการ', quantity: '930 บาท',
        status: 'PENDING_HR', submittedAt: '4 ส.ค. 09:22', submittedIso: '2026-08-04T09:22:00+07:00',
        breakdown: [
          { label: 'ค่าอาหาร 2 มื้อ', value: '160 บาท' },
          { label: 'ค่าเดินทาง', value: '320 บาท' },
          { label: 'ค่าที่พัก 1 คืน', value: '450 บาท' },
        ],
        timeline: [
          { action: 'สร้างคำขอ', by: 'อรทัย พูนสุข', at: '4 ส.ค. 2569 09:22', kind: 'create' },
          { action: 'อนุมัติโดยหัวหน้า', by: 'กิตติ ผจก.ขาย', at: '4 ส.ค. 2569 13:15', note: 'ตรวจใบเสร็จครบแล้ว', kind: 'approve' },
        ],
      },
      {
        id: 'REQ-2514', type: 'ot', employeeId: 'E1001', requesterName: 'สมชาย ใจดี', department: 'ช่างติดตั้ง',
        date: '2026-08-01', dateLabel: '1 ส.ค. 2569',
        detail: '17:30–19:30 น. · เก็บงานติดตั้งแอร์', quantity: '2.0 ชม.',
        status: 'PENDING_HR', submittedAt: '2 ส.ค. 08:15', submittedIso: '2026-08-02T08:15:00+07:00',
        breakdown: [{ label: '17:30–19:30', hours: '2.0 ชม.', value: '1.5x' }],
        timeline: [
          { action: 'สร้างคำขอ', by: 'สมชาย ใจดี', at: '2 ส.ค. 2569 08:15', kind: 'create' },
          { action: 'อนุมัติโดยหัวหน้า', by: 'วิเชียร หัวหน้าช่าง', at: '2 ส.ค. 2569 09:02', kind: 'approve' },
        ],
      },
      {
        id: 'REQ-2513', type: 'leave', employeeId: 'E1005', requesterName: 'มนตรี แก้วตา', department: 'ขับรถ',
        date: '2026-08-10', dateLabel: '10–11 ส.ค. 2569',
        detail: 'ลากิจ 2 วัน · ธุระครอบครัว', quantity: '2 วัน',
        status: 'PENDING_SUPERVISOR', submittedAt: '5 ส.ค. 14:40', submittedIso: '2026-08-05T14:40:00+07:00',
        timeline: [
          { action: 'สร้างคำขอ', by: 'มนตรี แก้วตา', at: '5 ส.ค. 2569 14:40', kind: 'create' },
        ],
      },
      {
        id: 'REQ-2512', type: 'ot', employeeId: 'E1006', requesterName: 'จารุวรรณ ทองดี', department: 'ผลิต',
        date: '2026-08-02', dateLabel: '2 ส.ค. 2569',
        detail: '18:00–20:00 น. · เร่งผลิตล็อตส่งลูกค้า', quantity: '2.0 ชม.',
        status: 'PENDING_HR', submittedAt: '2 ส.ค. 20:05', submittedIso: '2026-08-02T20:05:00+07:00',
        breakdown: [{ label: '18:00–20:00', hours: '2.0 ชม.', value: '1.5x' }],
        timeline: [
          { action: 'สร้างคำขอ', by: 'จารุวรรณ ทองดี', at: '2 ส.ค. 2569 20:05', kind: 'create' },
          { action: 'อนุมัติโดยหัวหน้า', by: 'สุรีย์ หัวหน้าผลิต', at: '3 ส.ค. 2569 08:11', kind: 'approve' },
        ],
      },
      {
        id: 'REQ-2511', type: 'expense', employeeId: 'E1007', requesterName: 'ธนกร ชื่นบาน', department: 'ช่างติดตั้ง',
        date: '2026-07-30', dateLabel: '30 ก.ค. 2569',
        detail: 'เบิกค่าอาหาร 1 รายการ', quantity: '80 บาท',
        status: 'APPROVED', submittedAt: '30 ก.ค. 18:44', submittedIso: '2026-07-30T18:44:00+07:00',
        timeline: [
          { action: 'สร้างคำขอ', by: 'ธนกร ชื่นบาน', at: '30 ก.ค. 2569 18:44', kind: 'create' },
          { action: 'อนุมัติโดยหัวหน้า', by: 'วิเชียร หัวหน้าช่าง', at: '31 ก.ค. 2569 08:30', kind: 'approve' },
          { action: 'อนุมัติโดย HR', by: 'มานะ บริหาร', at: '31 ก.ค. 2569 10:12', kind: 'approve' },
        ],
      },
      {
        id: 'REQ-2510', type: 'expense', employeeId: 'E1001', requesterName: 'สมชาย ใจดี', department: 'ช่างติดตั้ง',
        date: '2026-08-01', dateLabel: '1 ส.ค. 2569',
        detail: 'อาหาร 160 + เดินทาง 320', quantity: '480 บาท',
        status: 'PENDING_SUPERVISOR', submittedAt: '1 ส.ค. 18:30', submittedIso: '2026-08-01T18:30:00+07:00',
        breakdown: [
          { label: 'ค่าอาหาร 2 มื้อ', value: '160 บาท' },
          { label: 'ค่าเดินทาง', value: '320 บาท' },
        ],
        timeline: [
          { action: 'สร้างคำขอ', by: 'สมชาย ใจดี', at: '1 ส.ค. 2569 18:30', kind: 'create' },
        ],
      },
      {
        id: 'REQ-2509', type: 'leave', employeeId: 'E1001', requesterName: 'สมชาย ใจดี', department: 'ช่างติดตั้ง',
        date: '2026-08-12', dateLabel: '12 ส.ค. 2569',
        detail: 'ลาป่วย เต็มวัน · แนบใบรับรองแพทย์', quantity: '1 วัน',
        status: 'APPROVED', submittedAt: '4 ส.ค. 09:05', submittedIso: '2026-08-04T09:05:00+07:00',
        attachmentName: 'ใบรับรองแพทย์.jpg',
        timeline: [
          { action: 'สร้างคำขอ', by: 'สมชาย ใจดี', at: '4 ส.ค. 2569 09:05', kind: 'create' },
          { action: 'อนุมัติโดยหัวหน้า', by: 'วิเชียร หัวหน้าช่าง', at: '4 ส.ค. 2569 10:20', kind: 'approve' },
          { action: 'อนุมัติโดย HR', by: 'มานะ บริหาร', at: '4 ส.ค. 2569 13:02', kind: 'approve' },
        ],
      },
      {
        id: 'REQ-2501', type: 'ot', employeeId: 'E1001', requesterName: 'สมชาย ใจดี', department: 'ช่างติดตั้ง',
        date: '2026-07-28', dateLabel: '28 ก.ค. 2569',
        detail: '19:00–21:00 น. · เก็บงานติดตั้งแอร์', quantity: '2.0 ชม.',
        status: 'REJECTED', submittedAt: '28 ก.ค. 21:05', submittedIso: '2026-07-28T21:05:00+07:00',
        rejectReason: 'ช่วงเวลาไม่ตรงกับแผนงาน กรุณาปรับเวลาแล้วยื่นใหม่',
        breakdown: [{ label: '19:00–21:00', hours: '2.0 ชม.', value: '1.5x' }],
        timeline: [
          { action: 'สร้างคำขอ', by: 'สมชาย ใจดี', at: '28 ก.ค. 2569 21:05', kind: 'create' },
          { action: 'ปฏิเสธโดยหัวหน้า', by: 'วิเชียร หัวหน้าช่าง', at: '29 ก.ค. 2569 08:15', note: 'ช่วงเวลาไม่ตรงกับแผนงาน กรุณาปรับเวลาแล้วยื่นใหม่', kind: 'reject' },
        ],
      },
    ],

    tickets: [
      {
        id: 'TK-102', employeeId: 'E1001', requesterName: 'สมชาย ใจดี', department: 'ช่างติดตั้ง',
        category: 'แจ้งซ่อม', title: 'สว่านกระแทกเสียงผิดปกติ', detail: 'สว่าน Bosch GSB 13 มีเสียงหึ่ง ๆ ตอนเร่งรอบ น่าจะลูกปืนแตก ขอส่งซ่อมด่วนเพราะสัปดาห์หน้ามีติดตั้งที่บางนา',
        urgency: 'ด่วน', status: 'OPEN',
        createdAt: '6 ส.ค. 15:42', createdIso: '2026-08-06T15:42:00+07:00',
        timeline: [{ action: 'เปิดทิคเก็ต', by: 'สมชาย ใจดี', at: '6 ส.ค. 2569 15:42', kind: 'create' }],
      },
      {
        id: 'TK-101', employeeId: 'E1007', requesterName: 'ธนกร ชื่นบาน', department: 'ช่างติดตั้ง',
        category: 'เบิกอุปกรณ์', title: 'ขอเบิกถุงมือกันบาด L', detail: 'ถุงมือคู่เดิมขาด ใช้งานหนักช่วงติดตั้งแนวท่อ',
        urgency: 'ปกติ', status: 'IN_PROGRESS',
        createdAt: '5 ส.ค. 11:20', createdIso: '2026-08-05T11:20:00+07:00',
        timeline: [
          { action: 'เปิดทิคเก็ต', by: 'ธนกร ชื่นบาน', at: '5 ส.ค. 2569 11:20', kind: 'create' },
          { action: 'รับเรื่องแล้ว', by: 'มานะ บริหาร', at: '5 ส.ค. 2569 14:05', note: 'สั่งของแล้ว รอรับ 1–2 วัน', kind: 'progress' },
        ],
      },
      {
        id: 'TK-100', employeeId: 'E1002', requesterName: 'วรรณา ศรีสุข', department: 'คลังสินค้า',
        category: 'แจ้งซ่อม', title: 'ประตูม้วนคลัง B ล็อกไม่ลง', detail: 'ประตูม้วนชานฝั่งโหลดสินค้า ล็อกไม่ลงตั้งแต่เย็นวาน กังวลเรื่องความปลอดภัยของสินค้า',
        urgency: 'ด่วน', status: 'RESOLVED',
        createdAt: '3 ส.ค. 17:55', createdIso: '2026-08-03T17:55:00+07:00',
        timeline: [
          { action: 'เปิดทิคเก็ต', by: 'วรรณา ศรีสุข', at: '3 ส.ค. 2569 17:55', kind: 'create' },
          { action: 'รับเรื่องแล้ว', by: 'มานะ บริหาร', at: '3 ส.ค. 2569 18:20', kind: 'progress' },
          { action: 'ดำเนินการเสร็จสิ้น', by: 'ช่างบริษัทคู่สัญญา', at: '4 ส.ค. 2569 13:30', note: 'เปลี่ยนกุญแจใหม่แล้ว', kind: 'resolve' },
        ],
      },
    ],

    config: {
      holidays: [
        { date: '1 ม.ค. 2569', name: 'วันขึ้นปีใหม่', kind: 'นักขัตฤกษ์', otRate: '3.0x' },
        { date: '6 เม.ย. 2569', name: 'วันจักรี', kind: 'นักขัตฤกษ์', otRate: '3.0x' },
        { date: '13–15 เม.ย. 2569', name: 'สงกรานต์', kind: 'นักขัตฤกษ์', otRate: '3.0x' },
        { date: '1 พ.ค. 2569', name: 'วันแรงงาน', kind: 'วันหยุดบริษัท', otRate: '3.0x' },
        { date: '7 ส.ค. 2569', name: 'หยุดพิเศษปิดปรับปรุงโรงงาน', kind: 'วันหยุดพิเศษ', otRate: '3.0x' },
      ],
      allowances: [
        { name: 'ค่าอาหาร', defaultAmount: 80, ceiling: 240, active: true },
        { name: 'ค่าเดินทาง', defaultAmount: 0, ceiling: 500, active: true },
        { name: 'ค่าที่พัก', defaultAmount: 450, ceiling: 900, active: true },
        { name: 'อื่น ๆ', defaultAmount: 0, ceiling: null, active: true },
      ],
      otTiers: [
        { day: 'วันทำงาน', duration: 'ชั่วโมงที่ 1–2', window: '—', rate: '1.5x' },
        { day: 'วันทำงาน', duration: 'ชั่วโมงที่ 3 ขึ้นไป', window: '—', rate: '2.0x' },
        { day: 'วันทำงาน', duration: 'ทุกชั่วโมง', window: 'หลัง 22:00 น.', rate: '2.0x' },
        { day: 'วันหยุดประจำสัปดาห์', duration: 'ทุกชั่วโมง', window: '—', rate: '2.0x' },
        { day: 'วันหยุดพิเศษ', duration: 'ทุกชั่วโมง', window: '—', rate: '3.0x' },
      ],
      settings: { forceCheckout: '20:00', editCutoff: '09:00', retroOt: 2, retroExpense: 2 },
    },

    auditLog: [
      { at: '2 ส.ค. 2569 10:41', field: 'เวลาออกจากงานอัตโนมัติ', change: '21:00 → 20:00', by: 'มานะ บริหาร' },
      { at: '18 ก.ค. 2569 15:02', field: 'ยื่นเบิกย้อนหลังสูงสุด', change: '3 → 2 วัน', by: 'มานะ บริหาร' },
    ],
  };
}
