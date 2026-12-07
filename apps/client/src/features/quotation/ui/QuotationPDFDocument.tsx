import { useEffect } from "react";

import type { PDFPageDefinition } from "@src/features";

interface QuotationPDFDocumentProps {
  readonly pages: readonly PDFPageDefinition[];
  readonly onRenderComplete?: () => void;
}

/**
 * PDF 생성용 동적 페이지 문서 컴포넌트
 *
 * pages 배열을 기반으로 여러 PDFPage를 렌더링
 * - 고정 페이지(page-1, page-2)
 * - 동적 페이지(page-3, page-4, ...)
 */
export function QuotationPDFDocument({
  pages,
  onRenderComplete,
}: QuotationPDFDocumentProps) {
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
      }}
    >
      {pages.map(page => (
        <div
          key={page.key}
          data-page-key={page.key}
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
            {page.blocks.map(block => (
              <div key={block.id}>{block.content}</div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
