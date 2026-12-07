import { useState, useEffect } from "react";

import { Button } from "@solarteq/design-system";

import type {
  RpsEstimateInput,
  RpsEstimateResult as RpsEstimateResultType,
  PanelInfo,
} from "../model";
import { PANEL_TYPES, DEFAULT_RPS_INPUT } from "../model";

interface Props {
  onCalculate: (input: RpsEstimateInput) => void;
  isCalculating?: boolean;
  initialData?: Partial<RpsEstimateInput>;
  onUpdate?: (result: RpsEstimateResultType) => void;
}

export function RpsEstimateForm({
  onCalculate,
  isCalculating,
  initialData,
}: Props) {
  const [totalKw, setTotalKw] = useState(
    initialData?.totalKw ?? DEFAULT_RPS_INPUT.totalKw
  );
  const [panelCount, setPanelCount] = useState(
    initialData?.panelCount ?? DEFAULT_RPS_INPUT.panelCount
  );
  const [miAn, setMiAn] = useState<number | undefined>(initialData?.miAn);
  const [cableLengthM, setCableLengthM] = useState(
    initialData?.cableLengthM ?? 0
  );
  const [segmentMarkupPerKw, setSegmentMarkupPerKw] = useState(
    initialData?.segmentMarkupPerKw ?? 0
  );
  const [electricWorkPerKw, setElectricWorkPerKw] = useState(
    initialData?.electricWorkPerKw ?? 150000
  );
  const [permitCost, setPermitCost] = useState(
    initialData?.permitCost ?? 300000
  );
  const [droneMode, setDroneMode] = useState<"AUTO" | "BASIC" | "MW">(
    initialData?.droneMode ?? "AUTO"
  );
  const [projectAmount, setProjectAmount] = useState<number | undefined>(
    initialData?.projectAmount
  );
  const [selectedPanel, setSelectedPanel] = useState<PanelInfo>(
    PANEL_TYPES.find(
      p =>
        p.manufacturer === initialData?.panelManufacturer &&
        p.capacity === initialData?.panelCapacity &&
        p.grade === initialData?.panelGrade
    ) || PANEL_TYPES[0]
  );

  const fmt = (v: number) => v.toLocaleString("ko-KR");

  // 구간 인상 적용 여부 판단
  const inSegment =
    (totalKw >= 500 && totalKw <= 600) || (totalKw >= 1000 && totalKw <= 1100);

  // initialData가 변경될 때 state 업데이트
  useEffect(() => {
    if (initialData) {
      if (initialData.totalKw !== undefined) setTotalKw(initialData.totalKw);
      if (initialData.panelCount !== undefined)
        setPanelCount(initialData.panelCount);
      if (initialData.miAn !== undefined) setMiAn(initialData.miAn);
      if (initialData.cableLengthM !== undefined)
        setCableLengthM(initialData.cableLengthM);
      if (initialData.segmentMarkupPerKw !== undefined)
        setSegmentMarkupPerKw(initialData.segmentMarkupPerKw);
      if (initialData.electricWorkPerKw !== undefined)
        setElectricWorkPerKw(initialData.electricWorkPerKw);
      if (initialData.permitCost !== undefined)
        setPermitCost(initialData.permitCost);
      if (initialData.droneMode !== undefined)
        setDroneMode(initialData.droneMode);
      if (initialData.projectAmount !== undefined)
        setProjectAmount(initialData.projectAmount);

      // 패널 정보 업데이트
      if (
        initialData.panelManufacturer &&
        initialData.panelCapacity &&
        initialData.panelGrade
      ) {
        const panel = PANEL_TYPES.find(
          p =>
            p.manufacturer === initialData.panelManufacturer &&
            p.capacity === initialData.panelCapacity &&
            p.grade === initialData.panelGrade
        );
        if (panel) setSelectedPanel(panel);
      }
    }
  }, [initialData]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCalculate({
      totalKw,
      panelCount,
      panelManufacturer: selectedPanel.manufacturer,
      panelCapacity: selectedPanel.capacity,
      panelGrade: selectedPanel.grade,
      miAn,
      cableLengthM,
      segmentMarkupPerKw,
      electricWorkPerKw,
      permitCost,
      droneMode,
      projectAmount,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* 필수 입력 */}
      <div className="space-y-4">
        <div className="mb-2 flex items-center gap-2">
          <span className="rounded bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800">
            필수
          </span>
          <span className="text-sm font-medium text-gray-700">
            기본 설비 정보
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label
              htmlFor="totalKw"
              className="text-sm font-medium text-gray-700"
            >
              총 설비용량 (kW)
            </label>
            <input
              id="totalKw"
              type="text"
              value={`${fmt(totalKw)} kW`}
              onChange={e => {
                const value = e.target.value.replace(/[^0-9]/g, "");
                const newValue = Number(value);
                setTotalKw(newValue);
              }}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-right font-mono text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
              min={1}
              required
            />
          </div>
          <div className="space-y-2">
            <label
              htmlFor="panelCount"
              className="text-sm font-medium text-gray-700"
            >
              패널 개수 (장)
            </label>
            <input
              id="panelCount"
              type="text"
              value={`${fmt(panelCount)}장`}
              onChange={e => {
                const value = e.target.value.replace(/[^0-9]/g, "");
                const newValue = Number(value);
                setPanelCount(newValue);
              }}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-right font-mono text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
              min={1}
              required
            />
          </div>
        </div>

        {/* 패널 종류 선택 */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">
            패널 종류 선택
          </label>
          <select
            value={PANEL_TYPES.findIndex(
              p =>
                p.manufacturer === selectedPanel.manufacturer &&
                p.capacity === selectedPanel.capacity &&
                p.grade === selectedPanel.grade
            )}
            onChange={e => {
              const panel = PANEL_TYPES[Number(e.target.value)];
              setSelectedPanel(panel);

              // 패널 변경 시 자동으로 계산
              const newInput: RpsEstimateInput = {
                totalKw,
                panelCount,
                panelManufacturer: panel.manufacturer,
                panelCapacity: panel.capacity,
                panelGrade: panel.grade,
                miAn,
                cableLengthM,
                segmentMarkupPerKw,
                electricWorkPerKw,
                permitCost,
                droneMode,
                projectAmount,
              };
              onCalculate(newInput);
            }}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
          >
            {PANEL_TYPES.map((panel, index) => (
              <option key={index} value={index}>
                {panel.displayName} ({fmt(panel.unitPricePerKw)}원/kW)
              </option>
            ))}
          </select>
          <p className="text-xs text-yellow-600">
            ※ 1MW 기준 가격이며, 실제 적용 시 용량에 따라 조정될 수 있습니다
          </p>
        </div>
      </div>

      {/* 계산 버튼 */}

      <Button
        type="submit"
        className="h-12 w-full text-lg"
        disabled={isCalculating}
      >
        {isCalculating ? (
          <span className="flex items-center justify-center gap-2">
            <svg
              className="h-5 w-5 animate-spin"
              viewBox="0 0 24 24"
              fill="none"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            산출 중...
          </span>
        ) : (
          "RPS 견적 산출"
        )}
      </Button>
    </form>
  );
}
