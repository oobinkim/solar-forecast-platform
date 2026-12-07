import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { success } from '@/common/api-response';
import { LeaseComparisonService } from './lease-comparison.service';

@ApiTags('Lease Comparison')
@Controller('lease-comparison')
export class LeaseComparisonController {
  constructor(
    private readonly leaseComparisonService: LeaseComparisonService
  ) {}

  @Post()
  async compare(@Body() body: Record<string, unknown>) {
    return success(this.leaseComparisonService.compare(body));
  }
}
