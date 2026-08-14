import 'reflect-metadata';
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';

async function bootstrap() {
  // rawBody: true — webhook ของ LINE ต้องเอา body ดิบไปเทียบลายเซ็น HMAC เท่านั้น
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true });
  app.enableCors({ origin: true }); // เหมือน @fastify/cors origin: true เดิม
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: false,
      transform: false,
      stopAtFirstError: true,
      // คง error response format เดิมของ server.js: { error: '...' }
      exceptionFactory: (errors) => {
        const first = errors[0];
        const message = first?.constraints ? Object.values(first.constraints)[0] : 'ข้อมูลไม่ถูกต้อง';
        return new BadRequestException({ error: message });
      },
    }),
  );
  const port = Number(process.env.PORT ?? 8787);
  await app.listen(port, '0.0.0.0');
  console.log(`sucoot-svc-request (nestjs) listening on :${port}`);
}

void bootstrap();
