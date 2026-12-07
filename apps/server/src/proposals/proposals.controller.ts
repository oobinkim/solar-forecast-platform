import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Res,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { ApiConsumes, ApiTags } from '@nestjs/swagger';
import {
  FileFieldsInterceptor,
  FileInterceptor,
} from '@nestjs/platform-express';
import { Response } from 'express';
import { success } from '@/common/api-response';
import { ApiHttpException } from '@/common/http-error';
import { ProposalsService } from './proposals.service';

@ApiTags('Proposals')
@Controller('proposals')
export class ProposalsController {
  constructor(private readonly proposalsService: ProposalsService) {}

  @Post()
  @HttpCode(202)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'usage_file', maxCount: 1 },
      { name: 'images', maxCount: 10 },
    ])
  )
  async create(
    @UploadedFiles()
    files: {
      usage_file?: Express.Multer.File[];
      images?: Express.Multer.File[];
    },
    @Body() body: Record<string, unknown>
  ) {
    return success(
      await this.proposalsService.createProposal(
        body,
        files.usage_file?.[0],
        files.images || []
      ),
      202
    );
  }

  @Post('rps')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('layoutImage'))
  async createRps(
    @UploadedFile() layoutImage: Express.Multer.File,
    @Body('address') address: string,
    @Body('capacity') capacity: string,
    @Body('contractType') contractType: string,
    @Body('contractPeriod') contractPeriod: string
  ) {
    if (!address || !capacity) {
      throw new ApiHttpException(400, 'required_fields_missing');
    }

    return success(
      await this.proposalsService.createRpsProposal(
        address,
        capacity,
        layoutImage,
        contractType,
        contractPeriod
      )
    );
  }

  @Get('tasks/:taskId')
  async getTask(@Param('taskId') taskId: string) {
    return success(this.proposalsService.getTaskStatus(taskId));
  }

  @Get('download/:proposalId')
  async download(
    @Param('proposalId') proposalId: string,
    @Res() res: Response
  ) {
    const { proposalId: decodedProposalId, buffer } =
      this.proposalsService.getProposalFile(proposalId);
    const encodedFilename = encodeURIComponent(`${decodedProposalId}.pptx`);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="proposal.pptx"; filename*=UTF-8''${encodedFilename}`
    );
    res.setHeader('Content-Length', String(buffer.length));
    res.status(200).send(buffer);
  }
}
