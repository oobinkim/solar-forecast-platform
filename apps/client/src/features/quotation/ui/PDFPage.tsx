import type { ReactNode } from "react";

interface PDFPageProps {
  readonly pageKey: string;
  readonly children: ReactNode;
}

/**
 * PDF 페이지 단위 컴포넌트
 *
 * A4 세로 1장 크기를 책임지는 단위
 * - width: 210mm
 * - min-height: 297mm
 * - padding: 15mm
 * - box-sizing: border-box
 *
 * 페이지 내부에서는 절대 자동 분할 금지
 */
export function PDFPage({ pageKey, children }: PDFPageProps) {
  return (
    <div
      data-page-key={pageKey}
      className="relative bg-white"
      style={{
        width: "210mm",
        minHeight: "297mm",
        padding: "15mm",
        boxSizing: "border-box",
      }}
    >
      <div
        className="flex flex-col gap-[8mm]"
        style={{
          width: "180mm",
          minHeight: "267mm",
          overflow: "hidden",
        }}
      >
        {children}
      </div>
    </div>
  );
}
