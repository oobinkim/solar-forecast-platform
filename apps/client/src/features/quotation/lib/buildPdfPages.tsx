import type { PDFBlock, PDFPageDefinition } from "@src/features";

import { measureBlocks } from "./measureBlockHeight";

interface BuildPdfPagesOptions {
  readonly fixedPages: readonly PDFPageDefinition[];
  readonly dynamicBlocks?: readonly PDFBlock[];
  readonly maxUsableHeight: number;
}

/**
 * 동적 페이지 빌더
 *
 * 블록들을 측정하고 페이지 단위로 packing
 *
 * 규칙:
 * 1. fixedPages는 그대로 유지 (page-1, page-2)
 * 2. dynamicBlocks는 측정 후 page-3부터 자동 증식
 * 3. 블록이 페이지 중간에서 잘리지 않음
 * 4. 블록이 너무 크면 placeholder로 대체
 */
export async function buildPdfPages({
  fixedPages,
  dynamicBlocks = [],
  maxUsableHeight,
}: BuildPdfPagesOptions): Promise<readonly PDFPageDefinition[]> {
  if (dynamicBlocks.length === 0) {
    return fixedPages;
  }

  console.log(
    `[PDF] 동적 페이지 빌드 시작: ${dynamicBlocks.length}개 블록, 최대 높이 ${maxUsableHeight}px`
  );

  const measurements = await measureBlocks(dynamicBlocks, maxUsableHeight);

  const dynamicPages: PDFPageDefinition[] = [];
  let currentPageBlocks: PDFBlock[] = [];
  let currentPageHeight = 0;
  const GAP_HEIGHT = 32;

  for (const block of dynamicBlocks) {
    const measurement = measurements.get(block.id);

    if (!measurement) {
      console.warn(`⚠️ 블록 측정 실패: ${block.id}`);
      continue;
    }

    if (measurement.isTooLarge) {
      const fallbackBlock: PDFBlock = {
        id: `${block.id}-fallback`,
        content: (
          <div className="flex h-[200px] items-center justify-center rounded-[16px] border-2 border-dashed border-gray-300 bg-gray-50">
            <div className="flex flex-col items-center gap-[8px] text-center">
              <p className="text-[14pt] font-medium text-gray-600">
                블록이 너무 커서 표시할 수 없습니다
              </p>
              <p className="text-[10pt] text-gray-400">ID: {block.id}</p>
              <p className="text-[10pt] text-gray-400">
                높이: {Math.round(measurement.height)}px (최대:{" "}
                {maxUsableHeight}px)
              </p>
            </div>
          </div>
        ),
      };

      if (currentPageBlocks.length > 0) {
        dynamicPages.push({
          key: `page-${fixedPages.length + dynamicPages.length + 1}`,
          blocks: currentPageBlocks,
        });
        currentPageBlocks = [];
        currentPageHeight = 0;
      }

      dynamicPages.push({
        key: `page-${fixedPages.length + dynamicPages.length + 1}`,
        blocks: [fallbackBlock],
      });
      continue;
    }

    const blockHeightWithGap = measurement.height + GAP_HEIGHT;

    if (currentPageHeight + blockHeightWithGap > maxUsableHeight) {
      if (currentPageBlocks.length > 0) {
        dynamicPages.push({
          key: `page-${fixedPages.length + dynamicPages.length + 1}`,
          blocks: currentPageBlocks,
        });
        currentPageBlocks = [];
        currentPageHeight = 0;
      }
    }

    currentPageBlocks.push(block);
    currentPageHeight += blockHeightWithGap;
  }

  if (currentPageBlocks.length > 0) {
    dynamicPages.push({
      key: `page-${fixedPages.length + dynamicPages.length + 1}`,
      blocks: currentPageBlocks,
    });
  }

  const totalPages = [...fixedPages, ...dynamicPages];
  console.log(
    `✅ 동적 페이지 빌드 완료: 총 ${totalPages.length}페이지 (고정 ${fixedPages.length} + 동적 ${dynamicPages.length})`
  );

  return totalPages;
}
