import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  HttpCode,
  Logger,
  NotFoundException,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { DatabaseService } from '../database/database.service';
import { LineService } from './line.service';

@Controller('api/line')
export class LineController {
  private readonly logger = new Logger('LineWebhook');

  constructor(
    private readonly db: DatabaseService,
    private readonly line: LineService,
  ) {}

  @HttpCode(200)
  @Post('link')
  async link(@Body() body: { employeeId?: string; lineUserId?: string; displayName?: string }) {
    // TODO(gateway): production ต้องยืนยัน lineUserId จาก LIFF id_token ไม่ใช่รับตรง ๆ
    const { employeeId, lineUserId, displayName } = body ?? {};
    if (!lineUserId) throw new BadRequestException({ error: 'ต้องส่ง lineUserId จาก LIFF profile' });
    const emp = await this.db.findEmployee(employeeId);
    if (!emp) throw new NotFoundException({ error: 'ไม่พบพนักงาน' });
    await this.db.linkLine(emp.id, lineUserId, displayName ?? null);
    void this.line.pushMessage(lineUserId, [
      `เชื่อมบัญชี sucoot สำเร็จ — สวัสดีคุณ ${emp.name.split(' ')[0]} ระบบจะแจ้งผลคำขอและทิคเก็ตของคุณที่นี่`,
    ]);
    return { ok: true, employeeId, lineLinked: true };
  }

  @HttpCode(200)
  @Post('webhook')
  async webhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-line-signature') signature: string | undefined,
    @Body() body: { events?: any[] },
  ) {
    const rawBody = req.rawBody ? req.rawBody.toString('utf8') : '';
    if (!this.line.verifyWebhookSignature(rawBody, signature)) {
      throw new UnauthorizedException({ error: 'signature ไม่ถูกต้อง' });
    }
    for (const ev of body?.events ?? []) {
      if (ev.type === 'follow' && ev.source?.userId) {
        // ผู้ใช้เพิ่มเพื่อน OA → ชวนเชื่อมบัญชีผ่าน LIFF
        void this.line.pushMessage(ev.source.userId, [
          'ยินดีต้อนรับสู่ sucoot HR — กดเมนูด้านล่างเพื่อเชื่อมบัญชีพนักงานแล้วเริ่มใช้งาน',
        ]);
      } else {
        this.logger.log(`[line:webhook] ${ev.type} (ยังไม่ handle)`);
      }
    }
    return { ok: true };
  }
}
