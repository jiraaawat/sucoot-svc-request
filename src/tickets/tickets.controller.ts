import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { TicketsService } from './tickets.service';
import { CreateTicketDto, UpdateTicketStatusDto } from './dto/ticket.dto';

@Controller('api/tickets')
export class TicketsController {
  constructor(private readonly tickets: TicketsService) {}

  @Get()
  list(@Query('employeeId') employeeId?: string) {
    return this.tickets.list(employeeId);
  }

  /** 201 (NestJS default สำหรับ POST) — ตรง contract เดิม */
  @Post()
  create(@Body() body: CreateTicketDto) {
    return this.tickets.create(body);
  }

  @HttpCode(200)
  @Post(':id/status')
  updateStatus(@Param('id') id: string, @Body() body: UpdateTicketStatusDto) {
    return this.tickets.updateStatus(id, body);
  }
}
