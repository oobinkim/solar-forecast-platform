import { Module } from '@nestjs/common';
import { LeaseComparisonController } from './lease-comparison.controller';
import { LeaseComparisonService } from './lease-comparison.service';

@Module({
  controllers: [LeaseComparisonController],
  providers: [LeaseComparisonService],
})
export class LeaseComparisonModule {}
