import { IsOptional, IsString } from 'class-validator';

/** เปิด/ปิดสิทธิ์พนักงาน — เช็คค่า ACTIVE|INACTIVE เชิงความหมายใน service */
export class UpdateStatusDto {
  @IsOptional()
  @IsString({ message: 'สถานะต้องเป็น ACTIVE หรือ INACTIVE' })
  status?: string;

  /**
   * ผู้กระทำ (Phase demo) — ต้องเป็น role=hr ที่ ACTIVE
   * TODO(gateway): เปลี่ยนเป็น JWT + RBAC แล้วเอา field นี้ออกจาก body
   */
  @IsOptional()
  @IsString({ message: 'เฉพาะ HR เท่านั้นที่จัดการพนักงานได้' })
  actorEmployeeId?: string;
}
