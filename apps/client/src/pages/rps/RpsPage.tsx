import { useState, useCallback, useEffect } from "react";

import {
  calculateRpsEstimate,
  RpsEstimateForm,
  RpsEstimateResultView,
} from "@src/features/rps";
import { RpsProposalModal } from "@src/features/proposal";
import { MapSection } from "@src/widgets/quotation";
import { useQuotationData } from "@src/features";
import { useEstimateStore } from "@src/entities";
import type { RpsEstimateInput, RpsEstimateResult } from "@src/features/rps";

export default function RpsPage() {
  const [result, setResult] = useState<RpsEstimateResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [showProposalModal, setShowProposalModal] = useState(false);

  // Quotation 데이터에서 패널 정보 가져오기
  const { data: quotationData } = useQuotationData();

  // Store에서 필요한 값 가져오기
  const totalPanels = useEstimateStore(state => state.totalPanels);
  const rpsInput = useEstimateStore(state => state.rpsInput);
  const setRpsInput = useEstimateStore(state => state.setRpsInput);
  const rpsResult = useEstimateStore(state => state.rpsResult);
  const setRpsResult = useEstimateStore(state => state.setRpsResult);
  const selectedLocation = useEstimateStore(state => state.selectedLocation);
  const detailedAddress = useEstimateStore(state => state.detailedAddress);

  // 폴리곤에서 선택된 패널 정보 가져오기
  const polygonPanelCount = quotationData?.totalPanels;
  const polygonTotalKw = polygonPanelCount ? polygonPanelCount * 0.715 : 0;

  // 초기 데이터 로드 시 자동 산출 (폴리곤 데이터 우선 사용)
  useEffect(() => {
    // 폴리곤에서 선택한 데이터가 있으면 사용
    if (polygonPanelCount && !rpsInput && !rpsResult) {
      const panelCount = polygonPanelCount;
      const totalKw = polygonTotalKw;

      const input: RpsEstimateInput = {
        totalKw,
        panelCount,
        panelManufacturer: "TRINA",
        panelCapacity: 720,
        panelGrade: "NONE",
        cableLengthM: 0,
        segmentMarkupPerKw: 0,
        electricWorkPerKw: 150000,
        permitCost: 300000,
        droneMode: "AUTO",
      };

      // Store에 입력값 저장
      setRpsInput(input);

      const calculated = calculateRpsEstimate(input);
      setResult(calculated);
      setRpsResult(calculated);
    } else if (rpsResult && !result) {
      // Store에 결과가 있으면 로드
      setResult(rpsResult);
    }
  }, [
    polygonPanelCount,
    polygonTotalKw,
    rpsInput,
    rpsResult,
    result,
    setRpsInput,
    setRpsResult,
  ]);

  const handleCalculate = (input: RpsEstimateInput) => {
    setIsCalculating(true);
    try {
      const calculated = calculateRpsEstimate(input);
      setResult(calculated);
      // Store에 입력값과 결과 저장
      setRpsInput(input);
      setRpsResult(calculated);
    } finally {
      setIsCalculating(false);
    }
  };

  const handleUpdateResult = useCallback(
    (updatedResult: RpsEstimateResult) => {
      setResult(updatedResult);
      setRpsResult(updatedResult);
    },
    [setRpsResult]
  );

  const proposalAddress = selectedLocation?.address
    ? `${selectedLocation.address}${detailedAddress ? ` ${detailedAddress}` : ""}`
    : detailedAddress || quotationData?.location?.address || "";
  const proposalPanelCount =
    result?.panelCount ?? polygonPanelCount ?? totalPanels ?? 0;
  const proposalCapacityKw =
    result?.totalKw ??
    polygonTotalKw ??
    (totalPanels ? totalPanels * 0.715 : 0);

  return (
    <div className="mx-auto max-w-5xl space-y-8 p-6">
      <div>
        <h1 className="text-2xl font-bold">RPS 발전사업 견적 산출</h1>
        <p className="mt-1 text-sm text-gray-500">
          사업기획팀 원도급 견적서 기준 금액 산출
        </p>
      </div>

      {/* 예상 배치 도면 */}
      <MapSection showLeasePrice={false} />

      <RpsEstimateForm
        onCalculate={handleCalculate}
        isCalculating={isCalculating}
        initialData={
          rpsInput || {
            totalKw:
              polygonTotalKw || totalPanels ? totalPanels * 0.715 : undefined,
            panelCount: polygonPanelCount || totalPanels,
          }
        }
      />

      {result && <RpsEstimateResultView result={result} />}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setShowProposalModal(true)}
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
        >
          RPS 제안서 생성
        </button>
      </div>

      <RpsProposalModal
        open={showProposalModal}
        onClose={() => setShowProposalModal(false)}
        prefill={{
          name:
            selectedLocation?.name ?? quotationData?.location?.name ?? "RPS",
          address: proposalAddress,
          capacity_kw: proposalCapacityKw,
          panel_count: proposalPanelCount,
        }}
      />
    </div>
  );
}
