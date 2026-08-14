import {
  BadRequestException,
  Controller,
  Get,
  NotFoundException,
  Query,
  Req,
  ServiceUnavailableException,
  UseGuards,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { AuthService } from './auth.service';
import { AuthGuard } from './auth.guard';

@Controller('api/auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get('line/start')
  lineStart(@Query('redirect_uri') redirectUri?: string) {
    if (!this.auth.lineLoginEnabled()) {
      throw new ServiceUnavailableException({ error: 'ยังไม่ได้ตั้งค่า LINE Login (LINE_LOGIN_CHANNEL_ID/SECRET)' });
    }
    if (!redirectUri) throw new BadRequestException({ error: 'ต้องส่ง redirect_uri' });
    const state = randomUUID();
    return { url: this.auth.buildAuthorizeUrl(redirectUri, state), state };
  }

  @Get('line/callback')
  async lineCallback(@Query('code') code?: string, @Query('redirect_uri') redirectUri?: string) {
    if (!this.auth.lineLoginEnabled()) {
      throw new ServiceUnavailableException({ error: 'ยังไม่ได้ตั้งค่า LINE Login' });
    }
    if (!code || !redirectUri) throw new BadRequestException({ error: 'ต้องส่ง code และ redirect_uri' });
    // TODO(gateway): ตรวจ state/nonce กับ store กัน CSRF — Phase นี้ client เก็บ state เอง
    const profile = await this.auth.exchangeCodeForProfile(code, redirectUri);
    const emp = await this.auth.employeeByLineId(profile.userId);
    if (!emp) {
      throw new NotFoundException({
        error: 'บัญชี LINE นี้ยังไม่ได้เชื่อมกับพนักงาน — เปิดผ่าน LIFF ในแอปพนักงานเพื่อเชื่อมก่อน',
        lineDisplayName: profile.displayName,
      });
    }
    const token = await this.auth.issueSession({ employeeId: emp.id, role: emp.role, name: emp.name });
    return { token, employee: { id: emp.id, name: emp.name, role: emp.role, department: emp.department } };
  }

  @Get('me-from-line')
  async meFromLine(@Req() req: any) {
    const lineUserId = String(req.headers['x-line-user-id'] ?? req.headers['x-line-userid'] ?? '');
    if (!lineUserId) {
      throw new NotFoundException({ error: 'ไม่ได้ส่ง x-line-user-id จาก LIFF' });
    }
    const emp = await this.auth.employeeByLineId(lineUserId);
    if (!emp) {
      throw new NotFoundException({
        error: 'บัญชี LINE นี้ยังไม่ได้เชื่อมกับพนักงาน — เปิดผ่าน LIFF ในแอปพนักงานเพื่อเชื่อมก่อน',
      });
    }
    return { employeeId: emp.id, role: emp.role, name: emp.name };
  }

  /** route เดียวที่บังคับ Bearer token (contract เดิม) */
  @UseGuards(AuthGuard)
  @Get('me')
  me(@Req() req: any) {
    const payload = req.session;
    return { employeeId: payload.sub, role: payload.role, name: payload.name };
  }
}
