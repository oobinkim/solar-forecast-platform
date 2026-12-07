import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async getStatus() {
    await this.prisma.$queryRaw`SELECT 1`;

    return {
      server: 'SolarteqForcast API',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      database: 'connected',
    };
  }
}
