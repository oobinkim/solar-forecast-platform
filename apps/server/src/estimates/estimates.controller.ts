import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { success } from '@/common/api-response';
import { EstimatesService } from './estimates.service';

@ApiTags('Estimates')
@Controller('estimates')
export class EstimatesController {
  constructor(private readonly estimatesService: EstimatesService) {}

  @Post('solar')
  async solar(@Body() body: Record<string, unknown>) {
    return success(this.estimatesService.solarEstimate(body));
  }

  @Post('rps')
  async rps(@Body() body: Record<string, unknown>) {
    return success(this.estimatesService.rpsEstimate(body));
  }

  @Post('rps/estimate-sync')
  async rpsSync(@Body() body: Record<string, unknown>) {
    return success(this.estimatesService.rpsEstimateSync(body));
  }

  @Post('layout')
  async layout(@Body() body: Record<string, unknown>) {
    return success(this.estimatesService.layoutEstimate(body));
  }

  @Get('solar/calculate/panels')
  async calculatePanels(
    @Query('roofArea') roofArea = '0',
    @Query('panelType') panelType = 'standard'
  ) {
    return success(
      this.estimatesService.calculatePanels(
        Number.parseFloat(roofArea),
        panelType
      )
    );
  }

  @Post('solar/calculate/panels')
  async calculateTargetCapacity(@Body() body: Record<string, unknown>) {
    return success(
      this.estimatesService.calculateTargetCapacity(
        Number(body.targetCapacity || 0),
        String(body.panelType || 'standard')
      )
    );
  }

  @Get('solar/calculate/generation')
  async calculateGeneration(
    @Query('address') address = '',
    @Query('capacity') capacity = '0',
    @Query('angle') angle = '30',
    @Query('azimuth') azimuth = '180'
  ) {
    return success(
      this.estimatesService.calculateGeneration(
        address,
        Number.parseFloat(capacity),
        Number.parseFloat(angle),
        Number.parseFloat(azimuth)
      )
    );
  }
}
