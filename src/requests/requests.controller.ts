import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { RequestsService } from './requests.service';
import { CreateRequestDto } from './dto/create-request.dto';
import { ApproveRequestDto, CancelRequestDto, RejectRequestDto } from './dto/request-action.dto';

@Controller('api/requests')
export class RequestsController {
  constructor(private readonly requests: RequestsService) {}

  @Get()
  list(@Query('employeeId') employeeId?: string, @Query('viewer') viewer?: string) {
    return this.requests.list(employeeId, viewer);
  }

  /** 201 (NestJS default สำหรับ POST) — ตรง contract เดิม */
  @Post()
  create(@Body() body: CreateRequestDto) {
    return this.requests.create(body);
  }

  @HttpCode(200)
  @Post(':id/approve')
  approve(@Param('id') id: string, @Body() body: ApproveRequestDto) {
    return this.requests.approve(id, body);
  }

  @HttpCode(200)
  @Post(':id/reject')
  reject(@Param('id') id: string, @Body() body: RejectRequestDto) {
    return this.requests.reject(id, body);
  }

  @HttpCode(200)
  @Post(':id/cancel')
  cancel(@Param('id') id: string, @Body() body: CancelRequestDto) {
    return this.requests.cancel(id, body);
  }
}
