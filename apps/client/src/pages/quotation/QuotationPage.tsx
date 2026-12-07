import { useState, useEffect } from "react";

import {
  Header,
  MapSection,
  SavingsSection,
  ComparisonSection,
  PDFButton,
  SplashQuotation,
} from "@src/widgets";
import { useQuotationData, useLeasePrice } from "@src/features";
import { ProposalModal } from "@src/features/proposal";

/**
 * 견적서 페이지 - Widget 배치 전용
 */
function QuotationPage() {
  const { data: quotationData } = useQuotationData();
  const panelCount = quotationData?.totalPanels ?? 0;
  const { leaseData, isLoading, hasDuplicateTab } = useLeasePrice(panelCount);
  const [isPanelRendered, setIsPanelRendered] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [showProposalModal, setShowProposalModal] = useState(false);

  // 스플래시 종료 조건: 데이터 로드 완료 && 패널 렌더링 완료 && 중복 탭 없음
  useEffect(() => {
    // 중복 탭이 감지되면 스플래시 유지
    if (hasDuplicateTab) {
      return;
    }

    if (quotationData && !isLoading && isPanelRendered) {
      // 약간의 딜레이 후 스플래시 제거 (UX 개선)
      const timer = setTimeout(() => {
        setShowSplash(false);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [quotationData, isLoading, isPanelRendered, hasDuplicateTab]);

  return (
    <>
      {/* 백그라운드에서 렌더링되는 실제 컨텐츠 */}
      <div className="relative mx-auto flex w-full max-w-[1200px] flex-col items-center gap-[24px] px-[24px] py-[96px]">
        <Header />
        <MapSection onPanelRendered={() => setIsPanelRendered(true)} />
        <SavingsSection leaseData={leaseData} isLoading={isLoading} />
        <ComparisonSection leaseData={leaseData} isLoading={isLoading} />
        <PDFButton />

        <button
          type="button"
          onClick={() => setShowProposalModal(true)}
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
        >
          상세 설정 (제안서 생성)
        </button>

        <ProposalModal
          open={showProposalModal}
          onClose={() => setShowProposalModal(false)}
          prefill={{
            name: quotationData?.location?.name ?? "",
            address: quotationData?.location?.address ?? "",
            capacity_kw: Math.floor(panelCount * 0.715),
          }}
        />
      </div>

      {/* 스플래시 overlay */}
      {showSplash && <SplashQuotation />}
    </>
  );
}

export default QuotationPage;
