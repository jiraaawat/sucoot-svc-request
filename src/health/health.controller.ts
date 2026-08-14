import { Controller, Get } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Controller('api')
export class HealthController {
  constructor(private readonly db: DatabaseService) {}

  @Get('health')
  health() {
    return { ok: true, service: 'sucoot-svc-request', store: this.db.kind, time: new Date().toISOString() };
  }

  @Get('server-time')
  serverTime() {
    return { iso: new Date().toISOString(), epochMs: Date.now(), tz: 'Asia/Bangkok' };
  }
}
