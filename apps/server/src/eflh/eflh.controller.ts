import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { success } from '@/common/api-response';
import { EflhService } from './eflh.service';

@ApiTags('EFLH Analysis')
@Controller('eflh')
export class EflhController {
  constructor(private readonly eflhService: EflhService) {}

  @Post('analyze')
  async analyze(@Body() body: Record<string, unknown>) {
    return success(this.eflhService.analyze(body));
  }
}
