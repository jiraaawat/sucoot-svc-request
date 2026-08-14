import { Global, Module } from '@nestjs/common';
import { ThaiService } from './thai.service';
import { OtEngineService } from './ot-engine.service';

/** helpers กลางที่ทุก module ใช้ — global เพื่อไม่ต้อง import ซ้ำ */
@Global()
@Module({
  providers: [ThaiService, OtEngineService],
  exports: [ThaiService, OtEngineService],
})
export class CommonModule {}
