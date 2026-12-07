import { useEffect } from "react";

import type { LeasePriceResponse, QuotationData } from "@src/features";

import { Header } from "./PDFHeader";
import { MapSectionPDF } from "./PDFMapSection";
import { SavingsSectionPDF } from "./PDFSavingsSection";
import { ComparisonSectionPDF } from "./PDFComparisonSection";

interface QuotationPDFLayoutProps {
  readonly data: QuotationData;
  readonly leaseData: LeasePriceResponse;
  readonly mapImageUrl?: string;
  readonly onRenderComplete?: () => void;
}

/**
 * PDF 생성용 A4 세로 레이아웃 컴포넌트
 */
export function QuotationPDFLayout({
  data,
  leaseData,
  mapImageUrl,
  onRenderComplete,
}: QuotationPDFLayoutProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onRenderComplete?.();
    }, 100);
    return () => clearTimeout(timer);
  }, [onRenderComplete]);

  return (
    <div
      className="w-[210mm] bg-white"
      style={{
        fontFamily: "Pretendard, -apple-system, sans-serif",
        height: "594mm",
        overflow: "hidden",
      }}
    >
      {/* 페이지 1 */}
      <div
        className="relative bg-white"
        style={{
          width: "210mm",
          height: "297mm",
          padding: "15mm",
          boxSizing: "border-box",
        }}
      >
        <div
          className="flex flex-col gap-[8mm]"
          style={{
            width: "180mm",
            height: "267mm",
            overflow: "hidden",
          }}
        >
          <Header />
          <MapSectionPDF data={data} mapImageUrl={mapImageUrl} />
        </div>
      </div>

      {/* 페이지 2 */}
      <div
        className="relative bg-white"
        style={{
          width: "210mm",
          height: "297mm",
          padding: "15mm",
          boxSizing: "border-box",
        }}
      >
        <div
          className="flex flex-col gap-[8mm]"
          style={{
            width: "180mm",
            height: "267mm",
            overflow: "hidden",
          }}
        >
          <SavingsSectionPDF leaseData={leaseData} />
          <ComparisonSectionPDF leaseData={leaseData} />
        </div>
      </div>
    </div>
  );
}
