import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

/**
 * AuthGuard กลาง — ใช้เฉพาะ route ที่บังคับ Bearer token (ตอนนี้มีแค่ GET /api/auth/me)
 * ระวัง: ระบบเดิมเป็น demo auth — route อื่นรับ employeeId ผ่าน query/body ตรง ๆ ห้ามเอา guard นี้ไปครอบ
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const token = String(req.headers.authorization ?? '').replace(/^Bearer /, '');
    if (!token) throw new UnauthorizedException({ error: 'ไม่มี session' });
    try {
      req.session = await this.jwt.verifyAsync(token);
      return true;
    } catch {
      throw new UnauthorizedException({ error: 'session หมดอายุหรือไม่ถูกต้อง' });
    }
  }
}
