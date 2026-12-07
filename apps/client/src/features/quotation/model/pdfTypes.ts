import type { ReactNode } from "react";

/**
 * PDF 블록 타입
 *
 * 페이지 자동 증식을 위한 단위 요소
 * - 각 블록은 독립적으로 측정 및 배치됨
 * - 블록이 페이지 중간에서 잘리지 않음
 */
export interface PDFBlock {
  readonly id: string;
  readonly content: ReactNode;
  readonly priority?: "high" | "normal";
  readonly minHeight?: number;
}

/**
 * PDF 페이지 정의
 *
 * 동적으로 생성된 페이지 구조
 */
export interface PDFPageDefinition {
  readonly key: string;
  readonly blocks: readonly PDFBlock[];
}

/**
 * 페이지 빌더 옵션
 */
export interface BuildPdfPagesOptions {
  readonly fixedBlocks: readonly PDFBlock[];
  readonly dynamicBlocks?: readonly PDFBlock[];
  readonly maxUsableHeight: number;
}

/**
 * 블록 측정 결과
 */
export interface BlockMeasurement {
  readonly blockId: string;
  readonly height: number;
  readonly isTooLarge: boolean;
}
