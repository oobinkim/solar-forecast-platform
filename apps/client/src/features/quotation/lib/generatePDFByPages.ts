import html2canvas from "html2canvas";
import jsPDF from "jspdf";

import type { PDFPageDefinition } from "@src/features";

interface GeneratePDFByPagesOptions {
  readonly container: HTMLDivElement;
  readonly pages: readonly PDFPageDefinition[];
  readonly onProgress?: (progress: number) => void;
}

/**
 * 페이지 단위로 PDF를 생성하여 ArrayBuffer로 반환
 *
 * 각 PDFPage를 순차적으로 캡처하여 jsPDF에 추가
 * - 페이지마다 독립적으로 캡처
 * - jsPDF.addPage()로 페이지 추가
 * - 페이지 경계가 명확히 유지됨
 * - 동적 페이지 배열(pages)을 기반으로 캡처
 * - ArrayBuffer를 반환하여 병합 가능
 */
export async function generatePDFByPages({
  container,
  pages,
  onProgress,
}: GeneratePDFByPagesOptions): Promise<ArrayBuffer> {
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  const totalPages = pages.length;
  const baseProgress = 60;
  const captureProgressRange = 30;

  console.log(`[PDF] 총 ${totalPages}페이지 캡처 시작`);

  for (const [index, page] of pages.entries()) {
    const pageElement = container.querySelector(
      `[data-page-key="${page.key}"]`
    ) as HTMLElement | null;

    if (!pageElement) {
      console.warn(`⚠️ 페이지 요소를 찾을 수 없음: ${page.key}`);
      continue;
    }

    console.log(`[PDF] 페이지 캡처 시작: ${page.key}`);

    // Map이 포함된 page-1은 추가 안정화 대기
    if (page.key === "page-1") {
      await new Promise(resolve => setTimeout(resolve, 300));
    }

    // 페이지 캡처
    const canvas = await html2canvas(pageElement, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff",
    });

    console.log(`✅ 페이지 캡처 완료: ${page.key}`);

    // PDF에 페이지 추가
    if (index > 0) {
      pdf.addPage();
    }

    const imgData = canvas.toDataURL("image/png");
    const imgWidth = 210;
    const imgHeight = 297;

    pdf.addImage(imgData, "PNG", 0, 0, imgWidth, imgHeight);

    const progress =
      baseProgress + (captureProgressRange * (index + 1)) / totalPages;
    onProgress?.(Math.round(progress));
  }

  console.log("[PDF] 모든 페이지 캡처 완료, PDF bytes 생성");

  onProgress?.(100);
  console.log("✅ PDF bytes 생성 완료");

  return pdf.output("arraybuffer") as ArrayBuffer;
}
