import { Injectable } from '@nestjs/common';
import { ApiHttpException } from '@/common/http-error';
import { PythonService } from '@/python/python.service';

@Injectable()
export class LeaseComparisonService {
  constructor(private readonly pythonService: PythonService) {}

  compare(body: Record<string, unknown>) {
    if (!body.panel_count || Number(body.panel_count) < 1) {
      throw new ApiHttpException(400, 'required_field_missing');
    }

    return this.pythonService.call('lease_comparison', body);
  }
}
