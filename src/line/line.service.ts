/**
 * LINE Messaging API client + webhook signature (svc-notify)
 * ถ้าไม่ตั้ง LINE_CHANNEL_ACCESS_TOKEN ทุกฟังก์ชันเป็น no-op ที่ log ไว้เฉย ๆ (เหมือนเดิม)
 */
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'node:crypto';

@Injectable()
export class LineService {
  private readonly logger = new Logger('Line');

  constructor(private readonly config: ConfigService) {}

  private token(): string | undefined {
    return this.config.get<string>('LINE_CHANNEL_ACCESS_TOKEN');
  }

  private secret(): string | undefined {
    return this.config.get<string>('LINE_CHANNEL_SECRET');
  }

  lineEnabled(): boolean {
    return Boolean(this.token());
  }

  /** push ข้อความหา LINE user — คืน true ถ้าส่งจริง, false ถ้า no-op */
  async pushMessage(to: string, texts: string[]): Promise<boolean> {
    if (!this.token()) {
      this.logger.log(`[line:skip] to=${to} :: ${texts[0]}`);
      return false;
    }
    const res = await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${this.token()}` },
      body: JSON.stringify({ to, messages: texts.map((text) => ({ type: 'text', text })) }),
    });
    if (!res.ok) {
      this.logger.error(`[line:push failed] ${res.status} ${await res.text()}`);
      return false;
    }
    return true;
  }

  /** ตรวจลายเซ็น webhook (x-line-signature) ด้วย channel secret — HMAC-SHA256 กับ body ดิบเท่านั้น */
  verifyWebhookSignature(rawBody: string, signature?: string): boolean {
    if (!this.secret() || !signature) return false;
    const digest = createHmac('sha256', this.secret()!).update(rawBody).digest('base64');
    return digest === signature;
  }
}
