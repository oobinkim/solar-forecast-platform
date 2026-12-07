import { Injectable } from '@nestjs/common';
import { ApiHttpException } from '@/common/http-error';
import { PythonService } from '@/python/python.service';

@Injectable()
export class EstimatesService {
  constructor(private readonly pythonService: PythonService) {}

  private requireFields(body: Record<string, unknown>, fields: string[]) {
    const missingFields = fields.filter(
      (field) => body[field] === undefined || body[field] === null
    );

    if (missingFields.length > 0) {
      throw new ApiHttpException(400, 'required_field_missing');
    }
  }

  solarEstimate(body: Record<string, unknown>) {
    this.requireFields(body, ['address', 'roofArea', 'monthlyBill']);

    const data = this.pythonService.call<{
      recommended_capacity: number;
      estimated_monthly_generation: number;
      monthly_savings: number;
      installation_cost: number;
      payback_period: number;
      annual_irr: number;
      co2_reduction: number;
    }>('solar_estimate', {
      address: body.address,
      roof_area: body.roofArea,
      monthly_bill: body.monthlyBill,
      household_type: body.householdType || 'general',
    });

    return {
      recommendedCapacity: data.recommended_capacity,
      estimatedMonthlyGeneration: data.estimated_monthly_generation,
      monthlySavings: data.monthly_savings,
      installationCost: data.installation_cost,
      paybackPeriod: data.payback_period,
      annualIRR: data.annual_irr,
      co2Reduction: data.co2_reduction,
    };
  }

  rpsEstimate(body: Record<string, unknown>) {
    this.requireFields(body, ['address', 'capacity', 'contractType']);

    const data = this.pythonService.call<{
      annual_revenue: number;
      rec_weight: number;
      rec_price: number;
      total_investment: number;
      npv: number;
      irr: number;
    }>('rps_estimate', {
      address: body.address,
      capacity: body.capacity,
      contract_type: body.contractType,
      contract_period: body.contractPeriod || 15,
      expected_smp: body.expectedSMP,
    });

    return {
      annualRevenue: data.annual_revenue,
      recWeight: data.rec_weight,
      recPrice: data.rec_price,
      totalInvestment: data.total_investment,
      npv: data.npv,
      irr: data.irr,
    };
  }

  rpsEstimateSync(body: Record<string, unknown>) {
    this.requireFields(body, ['address', 'capacity', 'contractType']);

    const data = this.pythonService.call<{
      proposal_id: string;
      download_url: string;
      annual_revenue: number;
      rec_weight: number;
      rec_price: number;
      total_investment: number;
      npv: number;
      irr: number;
    }>('rps_estimate_sync', {
      address: body.address,
      capacity: body.capacity,
      contract_type: body.contractType,
      contract_period: body.contractPeriod || 15,
      expected_smp: body.expectedSMP,
    });

    return {
      proposalId: data.proposal_id,
      downloadUrl: data.download_url,
      estimates: {
        annualRevenue: data.annual_revenue,
        recWeight: data.rec_weight,
        recPrice: data.rec_price,
        totalInvestment: data.total_investment,
        npv: data.npv,
        irr: data.irr,
      },
    };
  }

  layoutEstimate(body: Record<string, any>) {
    this.requireFields(body, [
      'roofDimensions',
      'panelType',
      'panelOrientation',
    ]);

    if (!body.roofDimensions?.width || !body.roofDimensions?.length) {
      throw new ApiHttpException(400, 'roof_dimensions_required');
    }

    const data = this.pythonService.call<Record<string, unknown>>(
      'layout_estimate',
      {
        roof_dimensions: body.roofDimensions,
        panel_type: body.panelType,
        panel_orientation: body.panelOrientation,
      }
    );

    return {
      panelCount: data.panel_count,
      totalCapacity: data.capacity_kw,
      utilizationRate: data.usable_area_m2,
      layoutImage: null,
      panelLayout: null,
      annualGeneration: null,
    };
  }

  calculatePanels(roofArea: number, panelType = 'standard') {
    if (!roofArea || roofArea <= 0) {
      throw new ApiHttpException(400, 'invalid_roof_area');
    }

    const panelAreas = {
      standard: 2.0,
      premium: 1.8,
      bifacial: 2.2,
    };
    const panelCapacities = {
      standard: 350,
      premium: 400,
      bifacial: 380,
    };

    const panelArea = panelAreas[panelType as keyof typeof panelAreas];
    const panelCapacity =
      panelCapacities[panelType as keyof typeof panelCapacities];
    const effectiveArea = roofArea * 0.8;
    const panelCount = Math.floor(effectiveArea / panelArea);
    const totalCapacity = (panelCount * panelCapacity) / 1000;
    const utilizationRate = ((panelCount * panelArea) / roofArea) * 100;

    return {
      panelCount,
      totalCapacity: Math.round(totalCapacity * 100) / 100,
      utilizationRate: Math.round(utilizationRate * 10) / 10,
    };
  }

  calculateTargetCapacity(targetCapacity: number, panelType = 'standard') {
    if (!targetCapacity || targetCapacity <= 0) {
      throw new ApiHttpException(400, 'invalid_target_capacity');
    }

    const panelCapacities = {
      standard: 350,
      premium: 400,
      bifacial: 380,
    };
    const panelAreas = {
      standard: 2.0,
      premium: 1.8,
      bifacial: 2.2,
    };
    const panelCapacity =
      panelCapacities[panelType as keyof typeof panelCapacities];
    const panelArea = panelAreas[panelType as keyof typeof panelAreas];
    const requiredPanels = Math.ceil((targetCapacity * 1000) / panelCapacity);
    const requiredArea = (requiredPanels * panelArea) / 0.8;
    const actualCapacity = (requiredPanels * panelCapacity) / 1000;

    return {
      requiredPanels,
      requiredArea: Math.round(requiredArea * 10) / 10,
      actualCapacity: Math.round(actualCapacity * 100) / 100,
    };
  }

  calculateGeneration(
    address: string,
    capacity: number,
    angle: number,
    azimuth: number
  ) {
    if (!address || !capacity || capacity <= 0) {
      throw new ApiHttpException(400, 'required_parameters_missing');
    }

    return this.pythonService.call('solar_calculate_generation', {
      address,
      capacity,
      angle,
      azimuth,
    });
  }
}
