import { Module } from '@nestjs/common';
import { EflhController } from './eflh.controller';
import { EflhService } from './eflh.service';

@Module({
  controllers: [EflhController],
  providers: [EflhService],
})
export class EflhModule {}
