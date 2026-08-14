import { IsOptional } from 'class-validator';

/**
 * หมายเหตุ contract: server.js เดิม coerce ด้วย Number(...) และ fallback ค่าเดิมถ้าแปลงไม่ได้
 * (ไม่มี error response เลย) — DTO นี้จึงไม่บังคับชนิด เพื่อคงพฤติกรรมเดิมเป๊ะ
 */
export class UpdateSettingsDto {
  @IsOptional()
  forceCheckout?: string;

  @IsOptional()
  editCutoff?: string;

  @IsOptional()
  retroOt?: number | string;

  @IsOptional()
  retroExpense?: number | string;

  @IsOptional()
  actorName?: string;
}
