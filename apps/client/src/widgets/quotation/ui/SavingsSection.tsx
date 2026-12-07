import { useRef } from "react";

import { Chart, Bars, Divider } from "@solarteq/design-system";

import {
  type LeasePriceResponse,
  COMPARISON_SERIES,
  KEPCO_SERIES,
} from "@src/features";

interface SavingsSectionProps {
  leaseData: LeasePriceResponse | null;
  isLoading: boolean;
}

/**
 * 예상 절감액 섹션 컴포넌트
 */
export function SavingsSection({ leaseData, isLoading }: SavingsSectionProps) {
  const calculations = leaseData?.calculations;

  // 20년간 절감액을 원화 형식으로 변환
  const savingsAmount = calculations?.savings_20years;
  const savingsPercent = Math.round(
    calculations?.savings_rate_lease_percent || 0
  );
  const formattedSavings = savingsAmount != null
    ? `${Math.round(savingsAmount).toLocaleString("ko-KR")}원`
    : "계산 중...";

  const chartRef = useRef<HTMLDivElement | null>(null);

  return (
    <>
      <h3 className="heading3 text-center">
        지금 리스하면
        <br />
        {isLoading ? "계산 중..." : formattedSavings} 절감 예상
      </h3>
      {!isLoading && calculations ? (
        <Chart className="flex !w-[300px] flex-row">
          <Bars
            ref={chartRef}
            className="relative"
            data={[
              {
                name: "리스",
                lease: calculations.total_lease_20years,
              },
            ]}
            series={COMPARISON_SERIES}
            maxValue={calculations.total_kepco_20years * 2}
          >
            <Bars.XAxis />
            <Bars.Series
              dataKey="lease"
              name="리스"
              color="#1E67EF"
              showLabel
              labelFormatter={value =>
                `${Math.floor(Number(value)).toLocaleString()}원`
              }
              tooltipContent={`약 ${savingsPercent}% 절감`}
            />
          </Bars>
          <Bars
            data={[
              {
                name: "한전",
                KEPCO: calculations.total_kepco_20years,
              },
            ]}
            series={KEPCO_SERIES}
            maxValue={calculations.total_kepco_20years * 1.5}
          >
            <Bars.XAxis />
            <Bars.Series
              dataKey="KEPCO"
              name="한전"
              color="#E1E3E8"
              showLabel
              labelFormatter={value =>
                `${Math.floor(Number(value)).toLocaleString()}원`
              }
            />
          </Bars>
        </Chart>
      ) : (
        <div className="flex h-[200px] items-center justify-center">
          <span className="body2 text-font-tertiary">데이터 로딩 중...</span>
        </div>
      )}
      <div className="body2 text-font-tertiary pt-[16px]">
        * 계산된 금액은 예시이며, 실제 분석 시 결과가 달라질 수 있습니다.
      </div>
      <Divider>
        <Divider.Rectangle />
      </Divider>
    </>
  );
}
