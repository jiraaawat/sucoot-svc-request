/**
 * Employees — เพิ่ม/แก้ไข/เปิด-ปิดสิทธิ์พนักงาน (ตาม docs/employee-management.md)
 * validation เชิงความหมาย + ข้อความภาษาไทยอยู่ที่นี่ (DTO เช็คชนิดพื้นฐานเท่านั้น)
 */
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { ThaiService } from '../common/thai.service';
import { PENDING } from '../common/serializers';
import type { Employee } from '../common/types';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { UpdateStatusDto } from './dto/update-status.dto';

const ROLES = ['employee', 'supervisor', 'hr'] as const;
/** กันลูปไม่รู้จบตอนเดิน manager chain (ข้อมูลเสีย) */
const MAX_MANAGER_DEPTH = 50;

const statusOf = (e?: Employee) => e?.status ?? 'ACTIVE';

@Injectable()
export class EmployeesService {
  constructor(
    private readonly db: DatabaseService,
    private readonly thai: ThaiService,
  ) {}

  /** shape ตอบกลับของ POST/PUT/PATCH ตามเอกสาร */
  private async toResponse(e: Employee, extra?: Record<string, unknown>) {
    const manager = e.managerId ? await this.db.findEmployee(e.managerId) : undefined;
    return {
      id: e.id,
      name: e.name,
      department: e.department,
      role: e.role,
      managerName: manager?.name ?? null,
      status: statusOf(e),
      ...extra,
    };
  }

  private validateNameDepartmentRole(b: { name?: string; department?: string; role?: string }) {
    const name = b.name?.trim() ?? '';
    if (!name) throw new BadRequestException({ error: 'กรุณากรอกชื่อพนักงาน' });
    if (name.length > 255) throw new BadRequestException({ error: 'ชื่อพนักงานต้องไม่เกิน 255 ตัวอักษร' });
    const department = b.department?.trim() ?? '';
    if (!department) throw new BadRequestException({ error: 'กรุณาระบุแผนก' });
    if (department.length > 100) throw new BadRequestException({ error: 'แผนกต้องไม่เกิน 100 ตัวอักษร' });
    if (!ROLES.includes(b.role as (typeof ROLES)[number])) {
      throw new BadRequestException({ error: 'role ไม่ถูกต้อง' });
    }
    return { name, department, role: b.role! };
  }

  /** หัวหน้าต้องมีอยู่จริงและ ACTIVE + ห้ามเกิดวงวาร (A→B→A) — คืน employee ของหัวหน้า */
  private async assertManager(managerId: string, employeeId?: string): Promise<Employee> {
    const manager = await this.db.findEmployee(managerId);
    if (!manager || statusOf(manager) !== 'ACTIVE') {
      throw new BadRequestException({ error: 'ไม่พบหัวหน้างาน' });
    }
    if (employeeId) {
      let cur: string | null | undefined = managerId;
      for (let depth = 0; depth < MAX_MANAGER_DEPTH && cur; depth++) {
        if (cur === employeeId) {
          throw new BadRequestException({ error: 'หัวหน้างานวนซ้ำ กรุณาตรวจสอบสายงาน' });
        }
        cur = (await this.db.findEmployee(cur))?.managerId;
      }
    }
    return manager;
  }

  async create(b: CreateEmployeeDto, actor: Employee) {
    const body = b ?? {};
    const { name, department, role } = this.validateNameDepartmentRole(body);
    const managerId = body.managerId?.trim() || null;
    if (managerId) await this.assertManager(managerId);

    const created = await this.db.createEmployeeTx({ name, department, role, managerId });
    await this.db.addAudit({
      at: this.thai.fmtThaiFull(),
      field: 'เพิ่มพนักงาน',
      change: `${created.id} ${name} (${department})`,
      by: actor.name,
    });
    return this.toResponse(created);
  }

  async update(id: string, b: Partial<CreateEmployeeDto>, actor: Employee) {
    const emp = await this.db.findEmployee(id);
    if (!emp) throw new NotFoundException({ error: 'ไม่พบพนักงาน' });
    const body = b ?? {};

    // แก้ได้เฉพาะ name/department/role/managerId — field ต้องห้าม (id, line_user_id, status) เมินเงียบ ๆ
    const patch: Partial<Pick<Employee, 'name' | 'department' | 'role'> & { managerId: string | null }> = {};
    if (body.name !== undefined) {
      const name = body.name?.trim() ?? '';
      if (!name) throw new BadRequestException({ error: 'กรุณากรอกชื่อพนักงาน' });
      if (name.length > 255) throw new BadRequestException({ error: 'ชื่อพนักงานต้องไม่เกิน 255 ตัวอักษร' });
      patch.name = name;
    }
    if (body.department !== undefined) {
      const department = body.department?.trim() ?? '';
      if (!department) throw new BadRequestException({ error: 'กรุณาระบุแผนก' });
      if (department.length > 100) throw new BadRequestException({ error: 'แผนกต้องไม่เกิน 100 ตัวอักษร' });
      patch.department = department;
    }
    if (body.role !== undefined) {
      if (!ROLES.includes(body.role as (typeof ROLES)[number])) {
        throw new BadRequestException({ error: 'role ไม่ถูกต้อง' });
      }
      patch.role = body.role!;
    }
    const managerNameOf = async (mid?: string | null) =>
      mid ? ((await this.db.findEmployee(mid))?.name ?? null) : null;
    if (body.managerId !== undefined) {
      const managerId = body.managerId?.trim() || null;
      if (managerId) await this.assertManager(managerId, id);
      patch.managerId = managerId;
    }

    // audit ทีละ field ที่เปลี่ยนจริง — ไม่มี field เปลี่ยน → ไม่เขียน audit log
    const audits: Array<{ field: string; change: string }> = [];
    if (patch.name !== undefined && patch.name !== emp.name) {
      audits.push({ field: 'ชื่อพนักงาน', change: `${emp.name} → ${patch.name}` });
    }
    if (patch.department !== undefined && patch.department !== emp.department) {
      audits.push({ field: 'แผนก', change: `${emp.department} → ${patch.department}` });
    }
    if (patch.role !== undefined && patch.role !== emp.role) {
      audits.push({ field: 'บทบาท', change: `${emp.role} → ${patch.role}` });
    }
    if (patch.managerId !== undefined && patch.managerId !== (emp.managerId ?? null)) {
      const before = await managerNameOf!(emp.managerId);
      const after = await managerNameOf!(patch.managerId);
      audits.push({ field: 'หัวหน้างาน', change: `${before ?? '-'} → ${after ?? '-'}` });
    }

    const next: Employee = { ...emp, ...patch };
    if (audits.length) {
      await this.db.updateEmployee(id, patch);
      const at = this.thai.fmtThaiFull();
      for (const a of audits) await this.db.addAudit({ at, ...a, by: actor.name });
    }
    return this.toResponse(next);
  }

  async updateStatus(id: string, b: UpdateStatusDto, actor: Employee) {
    const emp = await this.db.findEmployee(id);
    if (!emp) throw new NotFoundException({ error: 'ไม่พบพนักงาน' });
    const body = b ?? {};
    if (body.status !== 'ACTIVE' && body.status !== 'INACTIVE') {
      throw new BadRequestException({ error: 'สถานะต้องเป็น ACTIVE หรือ INACTIVE' });
    }
    if (body.status === 'INACTIVE' && actor.id === id) {
      throw new BadRequestException({ error: 'ไม่สามารถปิดสิทธิ์ตัวเองได้' });
    }

    // INACTIVE = soft disable, ไม่ลบข้อมูล — line_user_id/line_display_name คงไว้
    // TODO(gateway): enforce สิทธิ์ INACTIVE ใน auth/clock/requests ตอนติด JWT guard จริง
    const warnings: string[] = [];
    if (statusOf(emp) !== body.status) {
      await this.db.updateEmployeeStatus(id, body.status);
      await this.db.addAudit({
        at: this.thai.fmtThaiFull(),
        field: 'สถานะพนักงาน',
        change: `${statusOf(emp)} → ${body.status}`,
        by: actor.name,
      });
      if (body.status === 'INACTIVE') {
        const [requests, employees] = await Promise.all([this.db.requestsByEmployee(id), this.db.allEmployees()]);
        const pending = requests.filter((r) => PENDING(r.status)).length;
        if (pending > 0) warnings.push(`พนักงานมีคำขอค้างอนุมัติ ${pending} รายการ`);
        const subs = employees.filter((e) => e.managerId === id && statusOf(e) === 'ACTIVE').length;
        if (subs > 0) warnings.push(`พนักงาน ${subs} คนยังมีผู้จัดการคนนี้อยู่`);
      }
    }
    const next: Employee = { ...emp, status: body.status };
    return this.toResponse(next, warnings.length ? { warnings } : {});
  }
}
