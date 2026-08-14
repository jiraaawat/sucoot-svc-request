/**
 * Auth — LINE Login (OAuth) + JWT session (HS256, 12 ชม.)
 * flow: เปิด /api/auth/line/start → LINE authorize → callback แลก code
 * → ดึง profile (lineUserId) → หา employee ที่เชื่อมบัญชี → ออก JWT 12 ชม.
 */
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { DatabaseService } from '../database/database.service';
import type { Employee } from '../common/types';

@Injectable()
export class AuthService {
  constructor(
    private readonly config: ConfigService,
    private readonly jwt: JwtService,
    private readonly db: DatabaseService,
  ) {}

  private channelId(): string | undefined {
    return this.config.get<string>('LINE_LOGIN_CHANNEL_ID');
  }

  private channelSecret(): string | undefined {
    return this.config.get<string>('LINE_LOGIN_CHANNEL_SECRET');
  }

  lineLoginEnabled(): boolean {
    return Boolean(this.channelId() && this.channelSecret());
  }

  async issueSession(payload: { employeeId: string; role: string; name: string }): Promise<string> {
    return this.jwt.signAsync(
      { role: payload.role, name: payload.name },
      { subject: payload.employeeId, expiresIn: '12h' },
    );
  }

  /** สร้าง URL ไป LINE authorize — client เปิด URL นี้ */
  buildAuthorizeUrl(redirectUri: string, state: string): string {
    const u = new URL('https://access.line.me/oauth2/v2.1/authorize');
    u.searchParams.set('response_type', 'code');
    u.searchParams.set('client_id', this.channelId()!);
    u.searchParams.set('redirect_uri', redirectUri);
    u.searchParams.set('state', state);
    u.searchParams.set('scope', 'profile openid');
    return u.toString();
  }

  /** แลก code เป็น profile ของผู้ใช้ LINE */
  async exchangeCodeForProfile(code: string, redirectUri: string): Promise<{ userId: string; displayName: string; pictureUrl?: string }> {
    const tokenRes = await fetch('https://api.line.me/oauth2/v2.1/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: this.channelId()!,
        client_secret: this.channelSecret()!,
      }),
    });
    if (!tokenRes.ok) throw new Error(`LINE token exchange failed: ${tokenRes.status}`);
    const { access_token } = (await tokenRes.json()) as { access_token: string };

    const profileRes = await fetch('https://api.line.me/v2/profile', {
      headers: { authorization: `Bearer ${access_token}` },
    });
    if (!profileRes.ok) throw new Error(`LINE profile failed: ${profileRes.status}`);
    return profileRes.json() as Promise<{ userId: string; displayName: string; pictureUrl?: string }>;
  }

  /** หา employee ที่เชื่อมกับ lineUserId นี้ */
  employeeByLineId(lineUserId: string): Promise<Employee | null> {
    return this.db.findEmployeeByLineId(lineUserId);
  }
}
