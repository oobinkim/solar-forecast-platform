import { useCallback, useRef, useEffect, useMemo } from "react";

import {
  type NaverMarkerConfig,
  type PanelLayoutResult,
  NaverMap,
} from "@src/features";

const SOLARTEQ_LOCATION: naver.maps.LatLngObjectLiteral = {
  lat: 37.4176904,
  lng: 126.8822104,
};

const SOLARTEQ_MARKER: NaverMarkerConfig = {
  address: "광명시 양지로 21 유플래닛티타워",
};

// 테스트용 폴리곤 예시 (건물 지붕 형태)
const EXAMPLE_POLYGON: naver.maps.LatLngObjectLiteral[][] = [
  [
    { lat: 37.4176904, lng: 126.8822104 },
    { lat: 37.4177904, lng: 126.8824104 },
    { lat: 37.4175904, lng: 126.8826104 },
    { lat: 37.4173904, lng: 126.8825104 },
    { lat: 37.4174904, lng: 126.8823104 },
  ],
  [
    { lat: 37.418, lng: 126.883 },
    { lat: 37.41805, lng: 126.88315 },
    { lat: 37.41805, lng: 126.88325 },
    { lat: 37.418, lng: 126.88325 },
    { lat: 37.4179, lng: 126.8833 },
    { lat: 37.4178, lng: 126.8831 },
    { lat: 37.41795, lng: 126.88305 },
  ],
];

interface MapViewProps {
  readonly address?: string;
  readonly polygons?: naver.maps.LatLngObjectLiteral[][][];
  readonly selectedLocation?: {
    lat: number;
    lng: number;
    name?: string;
    address?: string;
  } | null;
  readonly onPanelLayoutCalculated?: (
    totalPanels: number,
    result: PanelLayoutResult
  ) => void;
  readonly mapType?: "normal" | "satellite";
}

function MapView({
  address = SOLARTEQ_MARKER.address,
  polygons,
  selectedLocation,
  onPanelLayoutCalculated,
  mapType = "normal",
}: MapViewProps) {
  const mapRef = useRef<naver.maps.Map | null>(null);
  const markerRef = useRef<naver.maps.Marker | null>(null);

  const isExternalAddress =
    address !== SOLARTEQ_MARKER.address && !selectedLocation;

  const mapCenter = useMemo(() => {
    if (selectedLocation?.lat && selectedLocation?.lng) {
      return { lat: selectedLocation.lat, lng: selectedLocation.lng };
    }
    return SOLARTEQ_LOCATION;
  }, [selectedLocation]);

  const mapMarker = useMemo(() => {
    if (isExternalAddress) {
      return { address };
    }
    if (selectedLocation) return undefined;
    return address ? { address } : SOLARTEQ_MARKER;
  }, [isExternalAddress, selectedLocation, address]);

  // 선택된 위치가 변경되면 지도 중심과 마커 업데이트
  // polygons가 있을 때는 autoFitBounds를 우선하므로 center 업데이트 무시
  useEffect(() => {
    if (!mapRef.current || !selectedLocation) return;
    if (selectedLocation.lat === 0 || selectedLocation.lng === 0) return;

    // polygons가 있으면 autoFitBounds가 center를 관리하므로 건너뛰기
    if (polygons && polygons.length > 0) return;

    const newCenter = new naver.maps.LatLng(
      selectedLocation.lat,
      selectedLocation.lng
    );

    mapRef.current.setCenter(newCenter);

    // 기존 마커 제거하고 새 마커 추가
    if (markerRef.current) {
      markerRef.current.setMap(null);
    }

    markerRef.current = new naver.maps.Marker({
      position: newCenter,
      map: mapRef.current,
      title: selectedLocation.name,
    });
  }, [selectedLocation, polygons]);

  const handleMapReady = useCallback((map: naver.maps.Map) => {
    mapRef.current = map;
    // PDF 생성을 위해 전역에 지도 인스턴스 저장
    (
      window as Window & { __pdfMapInstance?: naver.maps.Map }
    ).__pdfMapInstance = map;
  }, []);

  return (
    <div className="relative" data-pdf-visible-map>
      <NaverMap
        center={mapCenter}
        zoom={16}
        height="470px"
        marker={mapMarker}
        controls={{
          scaleControl: false,
        }}
        onMapReady={handleMapReady}
        enablePanelLayout={true}
        enableLODRenderer={true}
        lodColor={{ stroke: "#ff6b35", fill: "#ff6b35" }}
        polygons={polygons || [EXAMPLE_POLYGON]}
        onPanelLayoutCalculated={onPanelLayoutCalculated}
        initialMapType={mapType}
        autoFitBounds={true}
        disablePan
        disableScrollZoom
      />
    </div>
  );
}

export { MapView };
