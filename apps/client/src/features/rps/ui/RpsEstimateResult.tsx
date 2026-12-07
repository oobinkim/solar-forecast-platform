import { Chart, Bars } from "@solarteq/design-system";

import type {
  RpsEstimateResult as RpsEstimateResultType,
  RpsBreakdownItem,
} from "../model";

interface Props {
  result: RpsEstimateResultType;
}

export function RpsEstimateResult({ result }: Props) {
  const fmt = (v: number) => v.toLocaleString("ko-KR");

  // 비용 비중 차트 데이터 구성
  const chartData = [
    { name: "재료비", value: result.materialCost },
    { name: "노무비", value: result.laborCost },
    { name: "보험/수수료", value: result.feeCost },
  ];

  const chartSeries = [{ dataKey: "value", name: "비용", color: "#1E67EF" }];

  return (
    <div className="space-y-6">
      {/* 요약 카드 및 차트 레이아웃 */}
      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="flex-1 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg border border-gray-200 bg-white p-4">
              <p className="text-xs text-gray-500">총 설비용량</p>
              <p className="font-mono text-xl font-bold">
                {fmt(result.totalKw)} kW
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 bg-white p-4">
              <p className="text-xs text-gray-500">패널 수량</p>
              <p className="font-mono text-xl font-bold">
                {fmt(result.panelCount)}장
              </p>
            </div>
          </div>
          <div className="rounded-lg border border-blue-200 bg-blue-50 p-6">
            <p className="text-sm font-medium text-blue-600">
              최종 견적 총 비용
            </p>
            <p className="font-mono text-3xl font-bold text-blue-900">
              {fmt(result.totalCost)}원
            </p>
          </div>
        </div>

        {/* 비용 비중 차트 */}
        <div
          className="flex-1 rounded-lg border border-gray-200 bg-white p-4"
          style={{ minHeight: "350px" }}
        >
          <p className="mb-4 text-sm font-semibold text-gray-700">
            비용 구성 비중
          </p>
          <div className="h-[240px] w-full min-w-0 shrink-0">
            <Chart
              style={{
                width: "100%",
                height: "100%",
                maxWidth: "100%",
                display: "block",
              }}
            >
              <Bars data={chartData} series={chartSeries}>
                <Bars.XAxis />
                <Bars.Series
                  dataKey="value"
                  name="비용"
                  color="#1E67EF"
                  showLabel
                  labelFormatter={v => `${fmt(Number(v))}원`}
                />
              </Bars>
            </Chart>
          </div>
        </div>
      </div>

      {/* 상세 내역 (노란색 텍스트로 표시) */}
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-800">상세 내역</h3>
        </div>
        <div className="space-y-2">
          <p className="text-sm text-yellow-600">
            ※ 본 견적은 선택된 패널 종류에 따라 산출되었으며, 1MW 기준 단가를
            적용하였습니다.
          </p>
          <p className="text-sm text-yellow-600">
            ※ 실제 공사 시 현장 여건에 따라 가격이 변동될 수 있습니다.
          </p>
          <p className="text-sm text-yellow-600">
            ※ 상세 품목별 내역은 영업팀과 별도 협의하여 최종 확정합니다.
          </p>
          <p className="text-sm text-yellow-600">
            ※ 본 견적서의 유효기간은 발급일로부터 30일입니다.
          </p>
        </div>
      </div>
    </div>
  );
}
