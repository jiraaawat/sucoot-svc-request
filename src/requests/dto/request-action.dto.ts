import { IsOptional, IsString } from 'class-validator';

export class ApproveRequestDto {
  @IsOptional()
  @IsString()
  role?: string;

  @IsOptional()
  @IsString()
  actorName?: string;
}

export class RejectRequestDto {
  @IsOptional()
  reason?: string;

  @IsOptional()
  @IsString()
  role?: string;

  @IsOptional()
  @IsString()
  actorName?: string;
}

export class CancelRequestDto {
  @IsOptional()
  employeeId?: string;
}
