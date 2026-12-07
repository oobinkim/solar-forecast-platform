import { Injectable } from '@nestjs/common';
import { ApiHttpException } from '@/common/http-error';
import { PythonService } from '@/python/python.service';

@Injectable()
export class EflhService {
  constructor(private readonly pythonService: PythonService) {}

  analyze(body: Record<string, unknown>) {
    const requiredFields = [
      'latitude',
      'longitude',
      'capacity',
      'angle',
      'azimuth',
    ];

    const missingFields = requiredFields.filter(
      (field) => body[field] === undefined || body[field] === null
    );

    if (missingFields.length > 0) {
      throw new ApiHttpException(400, 'required_field_missing');
    }

    return this.pythonService.call('eflh_analyze', {
      latitude: body.latitude,
      longitude: body.longitude,
      capacity: body.capacity,
      angle: body.angle,
      azimuth: body.azimuth,
    });
  }
}
