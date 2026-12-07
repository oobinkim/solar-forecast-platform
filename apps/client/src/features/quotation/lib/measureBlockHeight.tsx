import { createRoot } from "react-dom/client";

import type { PDFBlock, BlockMeasurement } from "@src/features";

/**
 * 블록 높이 측정 유틸리티
 *
 * 오프스크린 컨테이너에서 블록을 렌더링하고 실제 DOM 높이를 측정
 *
 * 안정화 전략:
 * - document.fonts.ready 대기
 * - requestAnimationFrame 2회 대기
 * - 폰트/이미지 로딩 완료 후 측정
 */
export async function measureBlockHeight(
  block: PDFBlock,
  maxUsableHeight: number
): Promise<BlockMeasurement> {
  let container: HTMLDivElement | null = null;
  let root: ReturnType<typeof createRoot> | null = null;

  try {
    container = document.createElement("div");
    container.style.cssText = `
      position: fixed;
      left: -9999px;
      top: 0;
      width: 180mm;
      visibility: hidden;
      pointer-events: none;
      z-index: -1;
    `;
    document.body.appendChild(container);

    root = createRoot(container);
    await new Promise<void>(resolve => {
      root!.render(<div>{block.content}</div>);
      setTimeout(resolve, 0);
    });

    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(resolve));
    await new Promise(resolve => requestAnimationFrame(resolve));

    const rect = container.firstElementChild?.getBoundingClientRect();
    const height = rect?.height ?? 0;

    const isTooLarge = height > maxUsableHeight;

    return {
      blockId: block.id,
      height,
      isTooLarge,
    };
  } finally {
    if (root) {
      root.unmount();
    }
    if (container && container.parentNode) {
      document.body.removeChild(container);
    }
  }
}

/**
 * 여러 블록을 한 번에 측정
 */
export async function measureBlocks(
  blocks: readonly PDFBlock[],
  maxUsableHeight: number
): Promise<Map<string, BlockMeasurement>> {
  const measurements = new Map<string, BlockMeasurement>();

  for (const block of blocks) {
    const measurement = await measureBlockHeight(block, maxUsableHeight);
    measurements.set(block.id, measurement);

    if (measurement.isTooLarge) {
      console.warn(
        `⚠️ 블록이 너무 큼: ${block.id} (${measurement.height}px > ${maxUsableHeight}px)`
      );
    }
  }

  return measurements;
}
