import { useState } from "react";
import { createRoot } from "react-dom/client";
import html2canvas from "html2canvas";

import { Alert, Button } from "@solarteq/design-system";

import {
  type PDFBlock,
  useQuotationData,
  useLeasePrice,
  QuotationPDFDocument,
  renderMapToCanvas,
  generatePDFByPages,
  createFixedPdfPages,
  buildPdfPages,
  useTemplatePdfQuery,
  mergeWithTemplate,
  type PdfMetadata,
} from "@src/features";

/**
 * PDF 저장 버튼 컴포넌트 (P1.5 페이지 자동 증식)
 */
export function PDFButton() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);

  const { data: quotationData } = useQuotationData();
  const panelCount = quotationData?.totalPanels ?? 0;
  const { leaseData } = useLeasePrice(panelCount);
  const { data: templatePdfBytes } = useTemplatePdfQuery();

  const handlePDFDownload = async () => {
    if (!quotationData || !leaseData) {
      void Alert.show({
        title: "오류",
        message: "데이터를 불러오는 중입니다.",
        confirmText: "확인",
      });
      return;
    }

    setIsGenerating(true);
    setProgress(10);

    let container: HTMLDivElement | null = null;
    let root: ReturnType<typeof createRoot> | null = null;
    let fallbackLevel = 0;

    try {
      // 1. 화면의 네이버 지도 캡처 및 bounds 추출
      let mapBackgroundImageUrl: string | undefined;
      let mapBounds:
        | { minLat: number; maxLat: number; minLng: number; maxLng: number }
        | undefined;

      const mapContainer = document.querySelector("[data-pdf-visible-map]");
      if (mapContainer) {
        try {
          console.log("[PDF] 화면의 네이버 지도 캡처 시작");

          // 지도 인스턴스에서 현재 표시 영역(bounds) 추출
          const mapInstance = (
            window as Window & { __pdfMapInstance?: naver.maps.Map }
          ).__pdfMapInstance;
          if (mapInstance) {
            const bounds = mapInstance.getBounds() as naver.maps.LatLngBounds;
            mapBounds = {
              minLat: bounds.getSW().lat(),
              maxLat: bounds.getNE().lat(),
              minLng: bounds.getSW().lng(),
              maxLng: bounds.getNE().lng(),
            };
            console.log("[PDF] 지도 bounds 추출:", mapBounds);
          } else {
            console.warn("⚠️ 지도 인스턴스를 찾을 수 없음");
          }

          const mapCanvas = await html2canvas(mapContainer as HTMLElement, {
            useCORS: true,
            logging: false,
            scale: 2,
          });
          mapBackgroundImageUrl = mapCanvas.toDataURL("image/png");
          console.log("✅ 네이버 지도 캡처 완료");
        } catch (mapCaptureError) {
          console.error("❌ 지도 캡처 실패:", mapCaptureError);
        }
      } else {
        console.warn("⚠️ 지도 요소를 찾을 수 없음");
      }
      setProgress(20);

      // 2. 폴리곤 데이터로 canvas 생성
      let mapImageUrl: string | undefined;

      if (quotationData.polygon && quotationData.polygon.length > 0) {
        try {
          console.log("[PDF] Canvas 폴리곤 렌더링 시작");
          const polygonData =
            quotationData.polygon as naver.maps.LatLngObjectLiteral[][];

          // 패널 레이아웃 데이터를 PanelLayoutResult 형태로 변환
          // compact 배열 포맷: [cLat, cLng, c0lat, c0lng, c1lat, c1lng, c2lat, c2lng, c3lat, c3lng, rowId, colId, angle, polygonIndex?]
          const panelLayoutResult = quotationData.panelLayout
            ? {
                panels: quotationData.panelLayout.panels.map(p => ({
                  center: new naver.maps.LatLng(p[0], p[1]),
                  corners: [
                    new naver.maps.LatLng(p[2], p[3]),
                    new naver.maps.LatLng(p[4], p[5]),
                    new naver.maps.LatLng(p[6], p[7]),
                    new naver.maps.LatLng(p[8], p[9]),
                  ],
                  rowId: p[10],
                  colId: p[11],
                  angle: p[12],
                  ...(p[13] !== undefined && { polygonIndex: p[13] }),
                })),
                totalPanels: quotationData.panelLayout.totalPanels,
                rows: quotationData.panelLayout.rows,
                columns: quotationData.panelLayout.columns,
                orientation: quotationData.panelLayout.orientation,
                rowDetails: quotationData.panelLayout.rowDetails,
              }
            : null;

          mapImageUrl = await renderMapToCanvas({
            polygon: polygonData,
            panelLayoutResult,
            width: 1600,
            height: 1200,
            backgroundColor: "#f5f5f5",
            mapBackgroundImage: mapBackgroundImageUrl,
            mapBounds,
          });

          console.log("✅ Canvas 렌더링 완료");
          fallbackLevel = 1;
        } catch (canvasError) {
          console.error("❌ Canvas 렌더링 실패:", canvasError);
          mapImageUrl = "PLACEHOLDER";
          fallbackLevel = 3;
        }
      } else {
        console.warn("⚠️ 폴리곤 데이터 없음 - Placeholder 사용");
        mapImageUrl = "PLACEHOLDER";
        fallbackLevel = 3;
      }
      setProgress(35);

      // 2. 오프스크린 컨테이너 생성
      container = document.createElement("div");
      container.id = "pdf-offscreen-spike";
      container.style.cssText = `
        position: fixed;
        left: -9999px;
        top: 0;
        width: 210mm;
        background: white;
        opacity: 0;
        pointer-events: none;
        z-index: -1;
      `;
      document.body.appendChild(container);
      setProgress(40);

      // 3. 동적 페이지 빌드
      console.log("[PDF] 동적 페이지 빌드 시작");
      const fixedPages = createFixedPdfPages({
        data: quotationData,
        leaseData,
        mapImageUrl,
      });

      // 테스트용 동적 블록 (실제 환경에서는 조건부로 추가)
      // const dynamicBlocks = createMockDynamicBlocks(30);
      const dynamicBlocks: PDFBlock[] = [];

      const MAX_USABLE_HEIGHT_PX = 1004; // 267mm ≈ 1004px at 96dpi

      const pages = await buildPdfPages({
        fixedPages,
        dynamicBlocks,
        maxUsableHeight: MAX_USABLE_HEIGHT_PX,
      });

      console.log(`[PDF] 총 ${pages.length}페이지 생성`);
      setProgress(50);

      // 4. 오프스크린에 PDF 레이아웃 렌더링
      root = createRoot(container);
      await new Promise<void>(resolve => {
        root!.render(
          <QuotationPDFDocument pages={pages} onRenderComplete={resolve} />
        );
      });
      setProgress(55);

      // 안정화 대기
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(resolve));
      await new Promise(resolve => setTimeout(resolve, 500));
      setProgress(60);

      // 캡처 직전 opacity 1로 변경
      container.style.opacity = "1";

      // 5. 페이지 단위 PDF 생성 (base PDF bytes)
      console.log("[PDF] Base PDF bytes 생성 시작");
      const basePdfBytes = await generatePDFByPages({
        container,
        pages,
        onProgress: setProgress,
      });
      console.log("✅ Base PDF bytes 생성 완료");

      // 6. 템플릿 병합 시도
      let finalPdfBytes: ArrayBuffer | Uint8Array = basePdfBytes;
      let isMerged = false;

      if (templatePdfBytes) {
        try {
          console.log("[PDF] 템플릿과 병합 시도");
          const metadata: PdfMetadata = {
            title: "SOLARTEQ 견적서",
            author: "SOLARTEQ",
            subject: "솔라테크 리스 견적서",
            keywords: ["solar", "lease", "quotation", "solarteq"],
            creator: "SOLARTEQ Insight",
            producer: "https://solarteq-insight.com",
          };

          finalPdfBytes = await mergeWithTemplate({
            basePdfBytes,
            templatePdfBytes,
            metadata,
          });
          isMerged = true;
          console.log("✅ 템플릿 병합 완료");
        } catch (mergeError) {
          console.error("⚠️ 템플릿 병합 실패, base PDF만 사용:", mergeError);
        }
      } else {
        console.log("ℹ️ 템플릿 없음, base PDF만 사용");
      }

      // 7. PDF 다운로드
      const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      const filename = isMerged
        ? `견적서_통합_${timestamp}.pdf`
        : `견적서_${timestamp}.pdf`;

      const pdfBytes =
        "buffer" in finalPdfBytes
          ? Uint8Array.from(finalPdfBytes)
          : new Uint8Array(finalPdfBytes);
      const blob = new Blob([pdfBytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);

      const mapType = fallbackLevel === 1 ? "Canvas" : "Placeholder";
      console.log(
        `✅ PDF 다운로드 완료 (병합: ${isMerged ? "성공" : "없음"}, 지도: ${mapType})`
      );

      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (error) {
      console.error("❌ PDF 생성 실패:", error);
      void Alert.show({
        title: "오류",
        message: "PDF 생성에 실패했습니다. 다시 시도해주세요.",
        confirmText: "확인",
      });
    } finally {
      // cleanup 보장
      if (root) {
        root.unmount();
      }
      if (container && container.parentNode) {
        document.body.removeChild(container);
      }
      setIsGenerating(false);
      setProgress(0);
    }
  };

  return (
    <>
      <Button
        variant="primary"
        appearance="text"
        className="w-full max-w-[300px]"
        onClick={handlePDFDownload}
        disabled={isGenerating}
      >
        <Button.Text>
          {isGenerating ? `PDF 생성 중... ${progress}%` : "PDF로 저장하기"}
        </Button.Text>
      </Button>

      {isGenerating && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50">
          <div className="flex flex-col items-center gap-4 rounded-lg bg-white p-8">
            <p className="text-[14pt] font-medium">문서를 생성 중이에요.</p>
            <div className="h-2 w-[200px] overflow-hidden rounded-full bg-gray-200">
              <div
                className="h-full bg-blue-500 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-[10pt] text-gray-500">{progress}%</p>
          </div>
        </div>
      )}
    </>
  );
}
