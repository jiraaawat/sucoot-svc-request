import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import type { Employee } from '../common/types';

/**
 * HrActorGuard (Phase demo) — endpoint เขียนของ employees ต้องส่ง actorEmployeeId ใน body
 * และ actor ต้องเป็น role=hr ที่ status ACTIVE เท่านั้น (อ่านจาก body ตรง ๆ เหมือน demo auth เดิมของระบบ)
 * TODO(gateway): เปลี่ยนเป็น JWT + RBAC แล้วเอา actorEmployeeId ออกจาก body
 */
@Injectable()
export class HrActorGuard implements CanActivate {
  constructor(private readonly db: DatabaseService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const body = req.body ?? {};
    const headers = req.headers ?? {};

    // Prefer LIFF profile: client should send `x-line-user-id` header taken from liff.getProfile().userId
    const lineUserId = String(headers['x-line-user-id'] ?? headers['x-line-userid'] ?? '');
    let actor: Employee | null | undefined;
    if (lineUserId) {
      actor = await this.db.findEmployeeByLineId(lineUserId);
    } else {
      // Fallback: legacy demo field in body
      actor = await this.db.findEmployee(String(body?.actorEmployeeId ?? ''));
    }

    if (!actor || actor.role !== 'hr' || (actor.status ?? 'ACTIVE') !== 'ACTIVE') {
      throw new ForbiddenException({ error: 'เฉพาะ HR เท่านั้นที่จัดการพนักงานได้' });
    }
    req.hrActor = actor satisfies Employee;
    return true;
  }
}
