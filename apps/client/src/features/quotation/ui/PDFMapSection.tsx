import { useMemo } from "react";
import { Title } from "@solarteq/design-system";

import { MapView } from "@src/widgets";
import { calculateTotalCapacity, type QuotationData } from "@src/features";
import { cm } from "@src/shared";

interface MapSectionPDFProps {
  readonly data: QuotationData;
  readonly mapImageUrl?: string;
}

/**
 * PDF용 지도 섹션 컴포넌트
 */
export function MapSectionPDF({ data, mapImageUrl }: MapSectionPDFProps) {
  const selectedLocation = data.location
    ? {
        lat: data.location.lat,
        lng: data.location.lng,
        name: data.location.name,
        address: data.location.address,
      }
    : null;

  // 2D polygon 배열을 멀티 폴리곤 3D로 정규화
  const polygons3d = useMemo(() => {
    if (!data?.polygon || data.polygon.length === 0) {
      return undefined;
    }
    return data.polygon.map(ring => [ring]);
  }, [data.polygon]);

  const renderMap = () => {
    if (mapImageUrl === "PLACEHOLDER") {
      return (
        <div className="flex h-full w-full items-center justify-center rounded-[16px] bg-gray-100">
          <div className="flex flex-col items-center gap-[8px] text-center">
            <p className="text-[14pt] font-medium text-gray-600">
              지도는 실물 견적서에 포함됩니다
            </p>
            <p className="text-[10pt] text-gray-400">
              주소: {data.location?.address || ""}
            </p>
          </div>
        </div>
      );
    }

    if (mapImageUrl) {
      return (
        <img
          src={mapImageUrl}
          alt="지도"
          className="h-full w-full rounded-[16px] object-cover"
        />
      );
    }

    return (
      <MapView
        address={data.location?.address ?? undefined}
        selectedLocation={selectedLocation}
        polygons={polygons3d}
      />
    );
  };

  return (
    <div className="flex w-full flex-col gap-[16px] px-[16px]">
      <h4 className="heading4">예상 배치 도면</h4>
      <section
        className="flex w-full flex-col gap-[16px]"
        style={{ pageBreakInside: "avoid" }}
      >
        <div className="h-[470px] w-full overflow-hidden rounded-[16px]">
          {renderMap()}
        </div>
        <div
          className={cm(
            "flex w-full flex-col gap-[16px] p-[16px]",
            "border-line-secondary rounded-[16px] border-[1px]"
          )}
        >
          <Title as="h5">
            설치 주소
            <Title.Subtitle>{data.location?.address || ""}</Title.Subtitle>
          </Title>
          <Title as="h5">
            계약 기간
            <Title.Subtitle>20년</Title.Subtitle>
          </Title>
          <Title as="h5">
            리스 단가
            <Title.Subtitle>149원 / kWh</Title.Subtitle>
          </Title>
          <Title as="h5">
            설치 용량
            <Title.Subtitle>
              {calculateTotalCapacity(data.totalPanels)}
            </Title.Subtitle>
          </Title>
        </div>
      </section>
    </div>
  );
}
