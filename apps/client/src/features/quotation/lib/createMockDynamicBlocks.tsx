import type { PDFBlock } from "@src/features";

/**
 * 테스트용 동적 블록 생성
 *
 * 페이지 자동 증식을 테스트하기 위한 목업 데이터
 * - 실제 프로젝트에서는 실제 데이터 기반으로 블록 생성
 * - 예: 상세 항목 리스트, 약관, FAQ 등
 */
export function createMockDynamicBlocks(
  count: number = 30
): readonly PDFBlock[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `detail-item-${index + 1}`,
    content: (
      <div className="border-line-secondary flex w-full flex-col gap-[16px] rounded-[16px] border-[1px] p-[16px]">
        <h5 className="heading5">상세 항목 {index + 1}</h5>
        <div className="body2 text-font-secondary">
          이것은 페이지 자동 증식을 테스트하기 위한 목업 데이터입니다.
          <br />
          실제 환경에서는 시뮬레이션 결과, 상세 견적 내역, 약관 등의 실제
          컨텐츠가 들어갑니다.
        </div>
        <div className="flex justify-between">
          <span className="body3 text-font-tertiary">
            항목 번호: {index + 1}
          </span>
          <span className="body3 text-font-tertiary">총 {count}개 중</span>
        </div>
      </div>
    ),
  }));
}

/**
 * 큰 블록 생성 (페이지 오버플로우 테스트용)
 */
export function createOversizedBlock(): PDFBlock {
  return {
    id: "oversized-block-test",
    content: (
      <div className="border-line-secondary flex w-full flex-col gap-[16px] rounded-[16px] border-[1px] p-[16px]">
        <h5 className="heading5">매우 큰 블록 (테스트)</h5>
        <div className="flex h-[1200px] items-center justify-center bg-gray-50">
          <p className="text-[14pt] text-gray-600">
            이 블록은 의도적으로 페이지 높이를 초과하도록 만들어졌습니다
          </p>
        </div>
      </div>
    ),
  };
}
