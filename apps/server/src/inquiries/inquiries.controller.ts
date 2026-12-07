import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ApiConsumes, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { success } from '@/common/api-response';
import { ProposalsService } from '@/proposals/proposals.service';
import { InquiriesService } from './inquiries.service';
import { InquiryRequest } from './inquiries.types';

@ApiTags('Inquiries')
@Controller('inquiries')
export class InquiriesController {
  constructor(
    private readonly inquiriesService: InquiriesService,
    private readonly proposalsService: ProposalsService
  ) {}

  @Get()
  async list() {
    return success(await this.inquiriesService.list());
  }

  @Post()
  @HttpCode(201)
  async create(@Body() body: InquiryRequest) {
    return success(await this.inquiriesService.create(body), 201);
  }

  @Get('test')
  async test() {
    return success(this.inquiriesService.getTestResult());
  }

  @Get(':id')
  async getById(@Param('id') id: string) {
    return success(await this.inquiriesService.getById(id));
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: InquiryRequest) {
    return success(await this.inquiriesService.update(id, body));
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    return success(await this.inquiriesService.remove(id));
  }

  @Post('proposals')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('layoutImage'))
  async createProposal(
    @UploadedFile() layoutImage: Express.Multer.File,
    @Body('inquiryId') inquiryId: string
  ) {
    return success(
      await this.proposalsService.createInquiryProposal(inquiryId, layoutImage)
    );
  }
}
