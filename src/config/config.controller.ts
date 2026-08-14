/**
 * Config (F-09..F-12) — port logic จาก server.js เดิมทุกประการ
 */
import { Body, Controller, Get, Put } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { ThaiService } from '../common/thai.service';
import { UpdateSettingsDto } from './settings.dto';
import type { Settings } from '../common/types';

const SETTING_LABEL: Record<string, string> = {
  forceCheckout: 'เวลาออกจากงานอัตโนมัติ',
  editCutoff: 'เวลาปิดการแก้ไขคำขอ',
  retroOt: 'ยื่น OT ย้อนหลังสูงสุด',
  retroExpense: 'ยื่นเบิกย้อนหลังสูงสุด',
};

@Controller('api/config')
export class ConfigController {
  constructor(
    private readonly db: DatabaseService,
    private readonly thai: ThaiService,
  ) {}

  @Get('holidays')
  holidays() {
    return this.db.holidays();
  }

  @Get('ot-tiers')
  otTiers() {
    return this.db.otTiers();
  }

  @Get('allowance')
  async allowance() {
    // รูปแบบ admin (display strings) — employee form ใช้ /api/config/allowance-defaults
    const allowances = await this.db.allowances();
    return allowances.map((a) => ({
      name: a.name,
      defaultAmount: a.defaultAmount > 0 ? `${a.defaultAmount} บาท` : '—',
      ceiling: a.ceiling ? `${a.ceiling} บาท` : '—',
      active: a.active,
    }));
  }

  @Get('allowance-defaults')
  async allowanceDefaults() {
    // ฟอร์มเบิกของพนักงาน (F-05/F-11): name → จำนวนเงินตั้งต้น (number)
    const allowances = await this.db.allowances();
    return Object.fromEntries(allowances.filter((a) => a.active).map((a) => [a.name, a.defaultAmount]));
  }

  @Get('settings')
  settings() {
    return this.db.getSettings();
  }

  @Put('settings')
  async updateSettings(@Body() b: UpdateSettingsDto) {
    const body = b ?? {};
    const old = await this.db.getSettings();
    const next: Settings = {
      forceCheckout: body.forceCheckout ?? old.forceCheckout,
      editCutoff: body.editCutoff ?? old.editCutoff,
      retroOt: Number.isFinite(Number(body.retroOt)) ? Number(body.retroOt) : old.retroOt,
      retroExpense: Number.isFinite(Number(body.retroExpense)) ? Number(body.retroExpense) : old.retroExpense,
    };
    for (const k of Object.keys(next) as Array<keyof Settings>) {
      if (String(next[k]) !== String(old[k])) {
        const suffix = k.startsWith('retro') ? ' วัน' : '';
        // pushAudit เดิม unshift (ใหม่สุดอยู่หัว) — insert ตามลำดับ loop แล้วอ่าน seq desc ได้ลำดับเดิม
        await this.db.addAudit({
          at: this.thai.fmtThaiFull(),
          field: SETTING_LABEL[k],
          change: `${old[k]} → ${next[k]}${suffix}`,
          by: body.actorName ?? 'มานะ บริหาร',
        });
      }
    }
    await this.db.saveSettings(next);
    return next;
  }
}
