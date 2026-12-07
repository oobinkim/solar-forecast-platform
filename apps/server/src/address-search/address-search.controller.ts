import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { success } from '@/common/api-response';
import { AddressSearchService } from './address-search.service';

@ApiTags('Address')
@Controller('address-search')
export class AddressSearchController {
  constructor(private readonly addressSearchService: AddressSearchService) {}

  @Get()
  async search(
    @Query('keyword') keyword = '',
    @Query('page') page = '1',
    @Query('size') size = '10'
  ) {
    return success(
      await this.addressSearchService.search(
        keyword,
        Number.parseInt(page, 10) || 1,
        Math.min(Number.parseInt(size, 10) || 10, 50)
      )
    );
  }
}
