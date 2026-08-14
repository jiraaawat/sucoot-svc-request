import { IsArray, IsOptional, IsString } from 'class-validator';

/**
 * หมายเหตุ contract: validation เชิงความหมายทั้งหมด (type/date/startMin/items)
 * ทำใน service ตามลำดับเดิมของ server.js เพื่อคง error message + status code เดิมเป๊ะ
 * DTO นี้บังคับแค่ชนิดข้อมูลพื้นฐานเท่านั้น
 */
export class CreateRequestDto {
  @IsOptional()
  employeeId?: string;

  @IsOptional()
  @IsString({ message: 'type ต้องเป็น ot/leave/expense' })
  type?: 'ot' | 'leave' | 'expense';

  @IsOptional()
  @IsString({ message: 'date ต้องเป็น YYYY-MM-DD' })
  date?: string;

  @IsOptional()
  @IsString()
  endDate?: string;

  @IsOptional()
  @IsString()
  leaveType?: string;

  @IsOptional()
  @IsString()
  span?: string;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsString()
  attachmentName?: string;

  @IsOptional()
  @IsString()
  job?: string;

  /** นาทีจากเที่ยงคืน (ot) — service coerce ด้วย Number() เหมือนเดิม */
  @IsOptional()
  startMin?: number;

  @IsOptional()
  endMin?: number;

  /** รายการเบิก (expense) */
  @IsOptional()
  @IsArray({ message: 'ยอดเบิกต้องมากกว่า 0 (F-05)' })
  items?: Array<{ type: string; amount: number }>;
}
