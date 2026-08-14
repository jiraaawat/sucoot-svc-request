import { PartialType } from '@nestjs/mapped-types';
import { CreateEmployeeDto } from './create-employee.dto';

/**
 * partial update — ส่งเฉพาะ field ที่แก้ (name/department/role/managerId)
 * field ต้องห้าม (id, line_user_id, status) ถูกเมินเงียบ ๆ ที่ชั้น service
 */
export class UpdateEmployeeDto extends PartialType(CreateEmployeeDto) {}
