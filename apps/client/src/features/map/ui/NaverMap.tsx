import { useCallback, useEffect, useRef, useState } from "react";

import {
  usePanelLayout,
  usePolygonDrawer,
  waitForNaverMaps,
  useLODPanelRenderer,
  useMapResize,
  createNaverMap,
} from "../lib";
import type { NaverMapProps } from "../model";

import { MapLogo } from ".";

const DEFAULT_PANEL_CONFIG = {
  widthMm: 1303,
  heightMm: 2384,
  gapMm: 10,
  rowGapMm: 1000, // 1.0m × 1000
} as const;

const DEFAULT_ZOOM = 16;
const DEFAULT_WIDTH = "100%";
const DEFAULT_HEIGHT = "min(800px, calc(100dvh - 120px))";
function NaverMap({
  center,
  zoom = DEFAULT_ZOOM,
  width = DEFAULT_WIDTH,
  height = DEFAULT_HEIGHT,
  marker,
  controls,
  onMapReady,
  enablePanelLayout = false,
  panelConfig = DEFAULT_PANEL_CONFIG,
  disablePan = false,
  disableScrollZoom = false,
  polygons,
  onPanelLayoutCalculated,
  initialMapType = "normal",
  autoFitBounds = false,
  enableLODRenderer = false,
  lodColor,
}: NaverMapProps) {
  const mapInstanceRef = useRef<naver.maps.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const [map, setMap] = useState<naver.maps.Map | null>(null);

  // 폴리곤 그리기 훅 사용
  const { drawPolygons, clearPolygon } = usePolygonDrawer({ autoFitBounds });

  // 패널 자동배치 훅 사용
  const panelLayoutResult = usePanelLayout({
    polygons,
    panelConfig,
    enabled: enablePanelLayout,
  });

  // 패널 레이아웃 결과 변경 시 콜백 호출
  useEffect(() => {
    if (panelLayoutResult) {
      onPanelLayoutCalculated?.(
        panelLayoutResult.totalPanels,
        panelLayoutResult
      );
    }
  }, [panelLayoutResult, onPanelLayoutCalculated]);

  // LOD 패널 렌더링 훅 사용
  useLODPanelRenderer({
    map,
    panelLayoutResult,
    enabled: enableLODRenderer,
    color: lodColor,
  });

  // polygon 변경 시 폴리곤 다시 그리기
  useEffect(() => {
    if (!map) {
      return;
    }

    // polygon이 없으면 기존 폴리곤 제거
    if (!polygons || polygons.length === 0) {
      clearPolygon();
      return;
    }

    drawPolygons(map, polygons);
  }, [map, polygons, drawPolygons, clearPolygon]);

  const mapContainerCallbackRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (!node || mapInstanceRef.current) {
        return;
      }

      mapContainerRef.current = node;

      const initMap = () => {
        if (mapInstanceRef.current) {
          return;
        }
        const createdMap = createNaverMap({
          node,
          center,
          zoom,
          controls,
          disablePan,
          disableScrollZoom,
          marker,
          onMapReady,
          initialMapType,
        });
        mapInstanceRef.current = createdMap;
        setMap(createdMap);
      };
      waitForNaverMaps().then(initMap);
    },
    [
      center,
      zoom,
      controls,
      disablePan,
      disableScrollZoom,
      marker,
      onMapReady,
      initialMapType,
    ]
  );

  // 맵 리사이즈 훅 사용
  useMapResize({ map, containerRef: mapContainerRef });

  return (
    <div style={{ position: "relative", width, height }}>
      <div
        ref={mapContainerCallbackRef}
        style={{ width: "100%", height: "100%" }}
        data-testid="NaverMap"
      />
      <MapLogo className="absolute right-2 bottom-5" />
    </div>
  );
}

export { NaverMap };
