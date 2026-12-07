import { useCallback, useMemo } from "react";
import { Title } from "@solarteq/design-system";

import { MapView } from "@src/widgets";
import {
  useQuotationData,
  calculateTotalCapacity,
  LEASE_RATE_PER_KWH,
} from "@src/features";
import { cm } from "@src/shared";

interface MapSectionProps {
  readonly onPanelRendered?: () => void;
  readonly showLeasePrice?: boolean;
}

/**
 * 예상 배치 도면 섹션 컴포넌트
 */
export function MapSection({
  onPanelRendered,
  showLeasePrice = true,
}: MapSectionProps) {
  const { data: quotationData } = useQuotationData();

  // 2D polygon 배열을 멀티 폴리곤 3D로 정규화: [[ring]] 형태가 아닌 각각 독립 폴리곤으로
  const polygons3d = useMemo(() => {
    if (!quotationData?.polygon || quotationData.polygon.length === 0) {
      return undefined;
    }
    return quotationData.polygon.map(ring => [ring]);
  }, [quotationData]);

  // 패널 렌더링 완료 콜백 안정화 (렌더 루프 방지)
  const handlePanelRendered = useCallback(() => {
    onPanelRendered?.();
  }, [onPanelRendered]);

  if (!quotationData) {
    return (
      <div className="flex w-full flex-col gap-[16px] px-[16px]">
        <h4 className="heading4">예상 배치 도면</h4>
        <div className="flex h-[470px] w-full items-center justify-center">
          <span className="body2 text-font-tertiary">
            견적 데이터를 불러오는 중...
          </span>
        </div>
      </div>
    );
  }

  const selectedLocation = quotationData.location
    ? {
        lat: quotationData.location.lat,
        lng: quotationData.location.lng,
        name: quotationData.location.name,
        address: quotationData.location.address,
      }
    : null;

  return (
    <div className="flex w-full flex-col gap-[16px] px-[16px]">
      <h4 className="heading4">예상 배치 도면</h4>
      <section className="flex h-[470px] w-full flex-row justify-between gap-[16px] overflow-hidden">
        <div className="flex-1 overflow-hidden rounded-[16px]">
          <MapView
            address={quotationData.location?.address ?? undefined}
            selectedLocation={selectedLocation}
            polygons={polygons3d}
            mapType={quotationData.mapType}
            onPanelLayoutCalculated={handlePanelRendered}
          />
        </div>
        <div
          className={cm(
            "flex h-full w-[360px] flex-col gap-[16px] p-[16px]",
            "border-line-secondary overflow-y-auto rounded-[16px] border-[1px]"
          )}
        >
          <Title as="h5">
            설치 주소
            <Title.Subtitle>
              {quotationData.location?.address || ""}
              {quotationData.location?.detailedAddress &&
                ` ${quotationData.location.detailedAddress}`}
            </Title.Subtitle>
          </Title>
          <Title as="h5">
            계약 기간
            <Title.Subtitle>20년</Title.Subtitle>
          </Title>
          {showLeasePrice && (
            <Title as="h5">
              리스 단가
              <Title.Subtitle>{LEASE_RATE_PER_KWH}원 / kWh</Title.Subtitle>
            </Title>
          )}
          <Title as="h5">
            설치 용량
            <Title.Subtitle>
              {calculateTotalCapacity(quotationData.totalPanels)}
            </Title.Subtitle>
          </Title>
        </div>
      </section>
    </div>
  );
}
