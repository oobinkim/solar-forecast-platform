import { Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { success } from '@/common/api-response';
import { MigrationService } from './migration.service';

@ApiTags('Migration')
@Controller('migration')
export class MigrationController {
  constructor(private readonly migrationService: MigrationService) {}

  @Post('info')
  async info() {
    return success(await this.migrationService.info());
  }

  @Post('migrate')
  async migrate() {
    return success(this.migrationService.migrate());
  }

  @Post('clean')
  async clean() {
    return success(this.migrationService.clean());
  }
}
