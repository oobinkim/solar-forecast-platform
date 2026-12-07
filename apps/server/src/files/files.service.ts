import { promises as fs } from 'fs';
import path from 'path';
import { Injectable } from '@nestjs/common';
import { ApiHttpException } from '@/common/http-error';
import { proposalTemplatesDir, serverRoot } from '@/common/path-utils';

@Injectable()
export class FilesService {
  async getPdfTemplate() {
    const candidatePaths = [
      path.join(serverRoot, 'templates', 'proposal-template.pdf'),
      path.join(serverRoot, '..', 'templates', 'proposal-template.pdf'),
      path.join(
        serverRoot,
        'apps',
        'server',
        'templates',
        'proposal-template.pdf'
      ),
    ];

    for (const templatePath of candidatePaths) {
      try {
        await fs.access(templatePath);
        return {
          filePath: templatePath,
          buffer: await fs.readFile(templatePath),
        };
      } catch {
        continue;
      }
    }

    return null;
  }

  async getProposalTemplate() {
    const candidateDirs = [
      proposalTemplatesDir,
      path.join(serverRoot, '..', 'engine', 'proposal_templates'),
      path.join(serverRoot, 'proposal_templates'),
    ];

    for (const templateDir of candidateDirs) {
      try {
        const entries = await fs.readdir(templateDir);
        const pptxFiles = entries
          .filter((name) => name.toLowerCase().endsWith('.pptx'))
          .sort((a, b) => a.localeCompare(b, 'ko'));

        if (pptxFiles.length > 0) {
          const filePath = path.join(templateDir, pptxFiles[0]);
          return {
            filePath,
            filename: path.basename(filePath),
            buffer: await fs.readFile(filePath),
          };
        }
      } catch {
        continue;
      }
    }

    throw new ApiHttpException(404, 'template_file_not_found');
  }

  validateProposalUpload(
    file: Express.Multer.File | undefined,
    proposalType: string
  ) {
    if (!file) {
      throw new ApiHttpException(400, 'file_required');
    }

    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.ms-powerpoint',
      'image/jpeg',
      'image/png',
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      throw new ApiHttpException(400, 'invalid_file_type');
    }

    if (file.size > 20 * 1024 * 1024) {
      throw new ApiHttpException(400, 'file_size_exceeded');
    }

    return {
      fileId: `FILE${Date.now()}`,
      fileName: file.originalname,
      fileSize: file.size,
      fileType: file.mimetype,
      proposalType,
      status: 'uploaded',
      timestamp: new Date().toISOString(),
    };
  }
}
