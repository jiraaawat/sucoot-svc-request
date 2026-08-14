import { IsOptional, IsString } from 'class-validator';

/**
 * หมายเหตุ contract (เหมือน requests module): DTO บังคับแค่ชนิดข้อมูลพื้นฐาน
 * validation เชิงความหมาย (ว่าง/ยาวเกิน/role/manager มีจริง/วงวาร) ทำใน service
 * เพื่อคง error ordering + ข้อความภาษาไทยตามเอกสารออกแบบ
 */
export class CreateEmployeeDto {
  @IsOptional()
  @IsString({ message: 'กรุณากรอกชื่อพนักงาน' })
  name?: string;

  @IsOptional()
  @IsString({ message: 'กรุณาระบุแผนก' })
  department?: string;

  @IsOptional()
  @IsString({ message: 'role ไม่ถูกต้อง' })
  role?: string;

  @IsOptional()
  @IsString({ message: 'ไม่พบหัวหน้างาน' })
  managerId?: string;

  /**
   * ผู้กระทำ (Phase demo) — ต้องเป็น role=hr ที่ ACTIVE
   * TODO(gateway): เปลี่ยนเป็น JWT + RBAC แล้วเอา field นี้ออกจาก body
   */
  @IsOptional()
  @IsString({ message: 'เฉพาะ HR เท่านั้นที่จัดการพนักงานได้' })
  actorEmployeeId?: string;
}
