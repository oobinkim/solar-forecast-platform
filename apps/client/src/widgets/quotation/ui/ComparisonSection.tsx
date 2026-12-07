import { Chart, Bars } from "@solarteq/design-system";

import {
  formatCurrency,
  LEASE_SERIES,
  KEPCO_YEARLY_SERIES,
  type LeasePriceResponse,
} from "@src/features";

interface ComparisonSectionProps {
  leaseData: LeasePriceResponse | null;
  isLoading: boolean;
}

/**
 * 연간 요금 비교 섹션 컴포넌트
 */
export function ComparisonSection({ leaseData }: ComparisonSectionProps) {
  // yearly_breakdown에서 특정 연도(1, 5, 10, 15, 20) 데이터 추출
  const selectedYears = [1, 5, 10, 15, 20];
  const leaseYearlyData =
    leaseData?.yearly_breakdown
      ?.filter(item => selectedYears.includes(item.year))
      ?.map(item => ({
        name: `${item.year}년차`,
        lease: item.lease_cost,
      })) || [];

  const kepcoYearlyData =
    leaseData?.yearly_breakdown
      ?.filter(item => selectedYears.includes(item.year))
      ?.map(item => ({
        name: `${item.year}년차`,
        kepco: item.kepco_cost,
      })) || [];

  return (
    <section className="flex w-full flex-row justify-between gap-[16px] py-[24px]">
      <div className="flex flex-1 flex-col gap-[8px] px-[16px]">
        <h4 className="heading4">연간 리스 요금</h4>
        <Chart>
          <Bars
            data={leaseYearlyData}
            series={LEASE_SERIES}
            maxValue={(kepcoYearlyData.at(0)?.kepco as number) * 1.06}
          >
            <Bars.XAxis />
            <Bars.Series
              dataKey="lease"
              name="리스"
              color="#1E67EF"
              showLabel
              labelFormatter={value => formatCurrency(Number(value))}
            />
          </Bars>
        </Chart>
        <div className="body2 text-font-tertiary pt-[16px]">
          * 발전 효율 감소 및 전기 요금 상승률을 반영한 결과입니다.
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-[8px] px-[16px]">
        <h4 className="heading4">연간 한전 요금</h4>
        <Chart className="">
          <Bars
            data={kepcoYearlyData}
            series={KEPCO_YEARLY_SERIES}
            maxValue={(kepcoYearlyData.at(0)?.kepco as number) * 1.06}
          >
            <Bars.XAxis />
            <Bars.Series
              dataKey="kepco"
              name="한전"
              color="#E1E3E8"
              showLabel
              labelFormatter={value => formatCurrency(Number(value))}
            />
          </Bars>
        </Chart>
        <div className="body2 text-font-tertiary pt-[16px]">
          * 발전 효율 감소 및 전기 요금 상승률을 반영한 결과입니다.
        </div>
      </div>
    </section>
  );
}
