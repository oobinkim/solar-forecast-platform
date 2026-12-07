import {
  Controller,
  Get,
  HttpCode,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { success } from '@/common/api-response';
import { HealthService } from './health.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @HttpCode(200)
  async getHealth() {
    try {
      return success(await this.healthService.getStatus());
    } catch (error) {
      console.error('Health check failed:', error);
      throw new ServiceUnavailableException('service_unavailable');
    }
  }
}
