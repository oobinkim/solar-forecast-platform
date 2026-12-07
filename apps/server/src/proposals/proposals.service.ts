import fs from 'fs';
import os from 'os';
import path from 'path';
import { Injectable } from '@nestjs/common';
import { ApiHttpException } from '@/common/http-error';
import { proposalExportsDir } from '@/common/path-utils';
import { PythonService } from '@/python/python.service';

@Injectable()
export class ProposalsService {
  constructor(private readonly pythonService: PythonService) {}

  private ensureImageFile(
    file: Express.Multer.File | undefined | null
  ): Express.Multer.File {
    if (!file) {
      throw new ApiHttpException(400, 'layout_image_required');
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.mimetype)) {
      throw new ApiHttpException(400, 'invalid_image_format');
    }

    if (file.size > 10 * 1024 * 1024) {
      throw new ApiHttpException(400, 'file_size_exceeded');
    }

    return file;
  }

  async createProposal(
    body: Record<string, unknown>,
    usageFile: Express.Multer.File | undefined,
    images: Express.Multer.File[] = []
  ) {
    if (!usageFile) {
      throw new ApiHttpException(400, 'usage_file_required');
    }

    const firstImage = images[0];
    const buildFile = (file: Express.Multer.File) => ({
      name: file.originalname,
      content: Array.from(file.buffer),
    });

    const result = this.pythonService.call<{ proposal_id: string }>(
      'proposal_generate',
      {
        name: body.name,
        address: body.address,
        capacity_kw: Number(body.capacity_kw),
        power_supply_rate: Number(body.power_supply_rate || 149),
        re100_rate: Number(body.re100_rate || 71.1),
        carbon_offset_rate: Number(body.carbon_offset_rate || 3.99),
        rates: body.rates ? JSON.parse(String(body.rates)) : undefined,
        efficiency: body.efficiency
          ? JSON.parse(String(body.efficiency))
          : undefined,
        usage_file: buildFile(usageFile),
        images: firstImage
          ? {
              image: buildFile(firstImage),
              '{image}': buildFile(firstImage),
              layout_image: buildFile(firstImage),
              '{layout_image}': buildFile(firstImage),
              expected_layout: buildFile(firstImage),
              '{expected_layout}': buildFile(firstImage),
            }
          : undefined,
      }
    );

    return {
      task_id: result.proposal_id,
      status_url: `/api/proposals/tasks/${encodeURIComponent(result.proposal_id)}`,
    };
  }

  async createRpsProposal(
    address: string,
    capacity: string,
    layoutImage: Express.Multer.File | undefined,
    contractType: string,
    contractPeriod: string
  ) {
    const image = this.ensureImageFile(layoutImage);

    let imageTmpPath: string | null = null;

    try {
      const ext = image.mimetype.split('/')[1] || 'jpg';
      imageTmpPath = path.join(os.tmpdir(), `proposal_${Date.now()}.${ext}`);
      fs.writeFileSync(imageTmpPath, image.buffer);

      const data = this.pythonService.call<{
        file_path: string;
        proposal_id: string;
      }>('proposal_rps_generate', {
        address,
        capacity_kw: Number.parseFloat(capacity),
        name: address,
        contract_type: contractType || 'fixed',
        contract_period: Number.parseInt(contractPeriod || '15', 10),
        image_path: imageTmpPath,
      });

      return {
        taskId: data.proposal_id,
        status: 'completed',
        downloadUrl: `/api/proposals/download/${data.proposal_id}`,
        estimatedTime: 0,
      };
    } finally {
      if (imageTmpPath && fs.existsSync(imageTmpPath)) {
        fs.unlinkSync(imageTmpPath);
      }
    }
  }

  async createInquiryProposal(
    inquiryId: string,
    layoutImage: Express.Multer.File | undefined
  ) {
    if (!inquiryId) {
      throw new ApiHttpException(400, 'inquiry_id_required');
    }

    const image = this.ensureImageFile(layoutImage);

    let imageTmpPath: string | null = null;

    try {
      const ext = image.mimetype.split('/')[1] || 'jpg';
      imageTmpPath = path.join(os.tmpdir(), `inquiry_${Date.now()}.${ext}`);
      fs.writeFileSync(imageTmpPath, image.buffer);

      const data = this.pythonService.call<{
        file_path: string;
        proposal_id: string;
      }>('proposal_rps_generate', {
        name: inquiryId,
        address: inquiryId,
        capacity_kw: 100,
        image_path: imageTmpPath,
      });

      return {
        taskId: data.proposal_id,
        status: 'completed',
        estimatedTime: 0,
      };
    } finally {
      if (imageTmpPath && fs.existsSync(imageTmpPath)) {
        fs.unlinkSync(imageTmpPath);
      }
    }
  }

  getTaskStatus(taskId: string) {
    const decodedTaskId = decodeURIComponent(taskId);
    const filePath = path.join(proposalExportsDir, `${decodedTaskId}.pptx`);

    if (!fs.existsSync(filePath)) {
      return {
        task_id: decodedTaskId,
        status: 'FAILURE',
        error: 'proposal_not_found',
      };
    }

    return {
      task_id: decodedTaskId,
      status: 'SUCCESS',
      download_url: `/api/proposals/download/${encodeURIComponent(decodedTaskId)}`,
    };
  }

  getProposalFile(proposalId: string) {
    const decodedProposalId = decodeURIComponent(proposalId);
    const filePath = path.join(proposalExportsDir, `${decodedProposalId}.pptx`);

    if (!fs.existsSync(filePath)) {
      throw new ApiHttpException(404, 'proposal_not_found');
    }

    return {
      proposalId: decodedProposalId,
      filePath,
      buffer: fs.readFileSync(filePath),
    };
  }
}
