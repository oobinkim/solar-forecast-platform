import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';
import { InquiriesModule } from './inquiries/inquiries.module';
import { PythonModule } from './python/python.module';
import { AddressSearchModule } from './address-search/address-search.module';
import { EflhModule } from './eflh/eflh.module';
import { EstimatesModule } from './estimates/estimates.module';
import { LeaseComparisonModule } from './lease-comparison/lease-comparison.module';
import { ProposalsModule } from './proposals/proposals.module';
import { FilesModule } from './files/files.module';
import { MigrationModule } from './migration/migration.module';

@Module({
  imports: [
    PrismaModule,
    PythonModule,
    HealthModule,
    InquiriesModule,
    AddressSearchModule,
    EflhModule,
    EstimatesModule,
    LeaseComparisonModule,
    ProposalsModule,
    FilesModule,
    MigrationModule,
  ],
})
export class AppModule {}
