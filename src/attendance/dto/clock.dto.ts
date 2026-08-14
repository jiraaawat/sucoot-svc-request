import { IsOptional, IsString } from 'class-validator';

/**
 * หมายเหตุ contract: validation เชิงความหมาย (direction IN/OUT, idempotencyKey บังคับ)
 * ทำใน service ตามลำดับเดิมของ server.js (employee 404 → direction 400 → idempotencyKey 400)
 * DTO นี้บังคับแค่ชนิดข้อมูลพื้นฐานเท่านั้น
 */
export class ClockDto {
  @IsOptional()
  employeeId?: string;

  @IsOptional()
  @IsString({ message: 'direction ต้องเป็น IN หรือ OUT' })
  direction?: string;

  @IsOptional()
  @IsString({ message: 'ต้องส่ง idempotencyKey (E-08)' })
  idempotencyKey?: string;
}
