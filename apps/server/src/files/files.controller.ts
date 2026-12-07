import {
  Controller,
  Get,
  HttpCode,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
  Body,
} from '@nestjs/common';
import { ApiConsumes, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { success } from '@/common/api-response';
import { FilesService } from './files.service';

@ApiTags('File')
@Controller('file')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Get('template')
  @HttpCode(200)
  async getTemplate(@Res() res: Response) {
    const template = await this.filesService.getPdfTemplate();

    if (!template) {
      res.status(204).send();
      return;
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Length', String(template.buffer.length));
    res.status(200).send(template.buffer);
  }

  @Get('template/proposal')
  async getProposalTemplate(@Res() res: Response) {
    const template = await this.filesService.getProposalTemplate();

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="proposal-template.pptx"; filename*=UTF-8''${encodeURIComponent(template.filename)}`
    );
    res.setHeader('Content-Length', String(template.buffer.length));
    res.status(200).send(template.buffer);
  }

  @Post('proposals')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  async uploadProposal(
    @UploadedFile() file: Express.Multer.File,
    @Body('proposalType') proposalType = 'STANDARD'
  ) {
    return success(
      this.filesService.validateProposalUpload(file, proposalType)
    );
  }
}
