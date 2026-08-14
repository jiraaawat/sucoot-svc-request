import { Body, Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { AttendanceService } from './attendance.service';
import { ClockDto } from './dto/clock.dto';

@Controller('api/attendance')
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @Get('today')
  today(@Query('employeeId') employeeId?: string) {
    return this.attendance.today(employeeId);
  }

  @HttpCode(200)
  @Post('clock')
  clock(@Body() body: ClockDto) {
    return this.attendance.clock(body);
  }
}
