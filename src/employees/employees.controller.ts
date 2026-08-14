import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Controller('api/employees')
export class EmployeesController {
  constructor(private readonly db: DatabaseService) {}

  @Get()
  async list() {
    const employees = await this.db.allEmployees();
    const nameOf = (id?: string | null) => employees.find((e) => e.id === id)?.name ?? null;
    return employees.map((e) => ({
      id: e.id,
      name: e.name,
      department: e.department,
      role: e.role,
      managerId: e.managerId,
      managerName: nameOf(e.managerId),
      status: e.status ?? 'active',
      lineLinked: Boolean(e.lineUserId),
    }));
  }

  @Get(':id')
  async byId(@Param('id') id: string) {
    const e = await this.db.findEmployee(id);
    if (!e) throw new NotFoundException({ error: 'ไม่พบพนักงาน' });
    const { managerId, lineUserId, ...pub } = e;
    return { ...pub, lineLinked: Boolean(lineUserId) };
  }
}
