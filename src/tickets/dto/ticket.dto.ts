import { IsOptional, IsString } from 'class-validator';

/**
 * หมายเหตุ contract: validation เชิงความหมาย (category/title) ทำใน service
 * ตามลำดับเดิมของ server.js — DTO บังคับแค่ชนิดข้อมูลพื้นฐาน
 */
export class CreateTicketDto {
  @IsOptional()
  employeeId?: string;

  @IsOptional()
  @IsString({ message: 'category ไม่ถูกต้อง' })
  category?: string;

  @IsOptional()
  title?: string;

  @IsOptional()
  detail?: string;

  @IsOptional()
  @IsString()
  urgency?: string;
}

export class UpdateTicketStatusDto {
  @IsOptional()
  status?: string;

  @IsOptional()
  @IsString()
  actorName?: string;

  @IsOptional()
  @IsString()
  note?: string;
}
