import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { ApiHttpException } from '@/common/http-error';
import { InquiryRequest } from './inquiries.types';

@Injectable()
export class InquiriesService {
  constructor(private readonly prisma: PrismaService) {}

  private formatInquiry(inquiry: {
    soCreatedAt: Date;
    soUpdatedAt: Date;
    [key: string]: unknown;
  }) {
    return {
      ...inquiry,
      so_created_at: inquiry.soCreatedAt.toISOString(),
      so_updated_at: inquiry.soUpdatedAt.toISOString(),
    };
  }

  private ensureInquiryBody(body: InquiryRequest) {
    if (!body.so_user_address2 || body.so_user_address2.trim().length === 0) {
      throw new ApiHttpException(400, 'required_field_missing');
    }
  }

  async list() {
    const inquiries = await this.prisma.soUserInquiry.findMany({
      take: 10,
      orderBy: { soCreatedAt: 'desc' },
    });

    return inquiries.map((inquiry) => this.formatInquiry(inquiry));
  }

  async getById(id: string) {
    const inquiry = await this.prisma.soUserInquiry.findUnique({
      where: { soInquiryId: id },
    });

    if (!inquiry) {
      throw new ApiHttpException(404, 'resource_not_found');
    }

    return this.formatInquiry(inquiry);
  }

  async create(body: InquiryRequest) {
    this.ensureInquiryBody(body);

    const inquiryId = `INQ${Date.now().toString().slice(-5)}`;
    const inquiry = await this.prisma.soUserInquiry.create({
      data: {
        soInquiryId: inquiryId,
        soInquiryType: body.so_inquiry_type || 'ETC',
        soBusinessName: body.so_business_name || null,
        soUserName: body.so_user_name || '미입력',
        soPassword: body.so_password || '',
        soUserPhone: body.so_user_phone || '',
        soUserEmail: body.so_user_email || '',
        soUserZipCode: body.so_user_zip_code || '',
        soUserAddress1: body.so_user_address1 || '',
        soUserAddress2: body.so_user_address2 || '',
        soInquiryContent: body.so_inquiry_content || '',
      },
    });

    return {
      inquiry_id: inquiry.soInquiryId,
      created_at: inquiry.soCreatedAt.toISOString(),
    };
  }

  async update(id: string, body: InquiryRequest) {
    const existingInquiry = await this.prisma.soUserInquiry.findUnique({
      where: { soInquiryId: id },
    });

    if (!existingInquiry) {
      throw new ApiHttpException(404, 'resource_not_found');
    }

    const updated = await this.prisma.soUserInquiry.update({
      where: { soInquiryId: id },
      data: {
        soInquiryType: body.so_inquiry_type || existingInquiry.soInquiryType,
        soBusinessName: body.so_business_name ?? existingInquiry.soBusinessName,
        soUserName: body.so_user_name ?? existingInquiry.soUserName,
        soPassword: body.so_password || existingInquiry.soPassword,
        soUserPhone: body.so_user_phone ?? existingInquiry.soUserPhone,
        soUserEmail: body.so_user_email ?? existingInquiry.soUserEmail,
        soUserZipCode: body.so_user_zip_code ?? existingInquiry.soUserZipCode,
        soUserAddress1: body.so_user_address1 ?? existingInquiry.soUserAddress1,
        soUserAddress2: body.so_user_address2 ?? existingInquiry.soUserAddress2,
        soInquiryContent:
          body.so_inquiry_content ?? existingInquiry.soInquiryContent,
      },
    });

    return this.formatInquiry(updated);
  }

  async remove(id: string) {
    const existingInquiry = await this.prisma.soUserInquiry.findUnique({
      where: { soInquiryId: id },
    });

    if (!existingInquiry) {
      throw new ApiHttpException(404, 'resource_not_found');
    }

    await this.prisma.soUserInquiry.delete({
      where: { soInquiryId: id },
    });

    return null;
  }

  getTestResult() {
    return {
      status: 'Inquiry API is working correctly',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      endpoints: [
        'GET /api/inquiries',
        'POST /api/inquiries',
        'GET /api/inquiries/{id}',
        'PUT /api/inquiries/{id}',
        'DELETE /api/inquiries/{id}',
        'POST /api/inquiries/proposals',
      ],
    };
  }
}
