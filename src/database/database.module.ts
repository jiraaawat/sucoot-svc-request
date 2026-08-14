import { Global, Module } from '@nestjs/common';
import { DatabaseService } from './database.service';

/** Drizzle provider กลาง — global เพื่อให้ทุก module inject ได้โดยไม่ต้อง import ซ้ำ */
@Global()
@Module({
  providers: [DatabaseService],
  exports: [DatabaseService],
})
export class DatabaseModule {}
