import { useCallback, useRef } from "react";

import { normalizeLatLng } from "../utils";

interface UsePolygonDrawerOptions {
  strokeWeight?: number;
  strokeColor?: string;
  strokeOpacity?: number;
  fillColor?: string;
  fillOpacity?: number;
  autoFitBounds?: boolean;
}

type MultiPolygonLatLngLiterals = naver.maps.LatLngLiteral[][][]; // polygons[i][ring][point]

function usePolygonDrawer(options: UsePolygonDrawerOptions = {}) {
  const polygonsRef = useRef<naver.maps.Polygon[]>([]);

  const {
    strokeWeight = 3,
    strokeColor = "#00a0e9",
    strokeOpacity = 1,
    fillColor = "#00a0e9",
    fillOpacity = 0.3,
    autoFitBounds = true,
  } = options;

  const clearPolygon = useCallback(() => {
    polygonsRef.current.forEach(p => p.setMap(null));
    polygonsRef.current = [];
  }, []);

  const drawPolygons = useCallback(
    (mapInstance: naver.maps.Map, polygonsData: MultiPolygonLatLngLiterals) => {
      // 기존 폴리곤 제거
      clearPolygon();

      if (!polygonsData || polygonsData.length === 0) return;

      let bounds: naver.maps.LatLngBounds | null = null;

      // 폴리곤 그리기 + bounds 계산 (1번 순회)
      for (const rings of polygonsData) {
        // rings: [outerRing, hole1?, ...]
        if (!Array.isArray(rings) || rings.length === 0) continue;

        // outer ring만 사용 (ring[0])
        const outerRing = rings[0];
        if (!Array.isArray(outerRing) || outerRing.length < 3) continue;

        const paths: naver.maps.LatLng[][] = rings
          .filter(ring => Array.isArray(ring) && ring.length >= 3)
          .map(ring =>
            ring.map(point => {
              const { lat, lng } = normalizeLatLng(point);
              return new naver.maps.LatLng(lat, lng);
            })
          );

        if (paths.length === 0) continue;

        const polygon = new naver.maps.Polygon({
          map: mapInstance,
          paths,
          strokeWeight,
          strokeColor,
          strokeOpacity,
          fillColor,
          fillOpacity,
        });

        polygonsRef.current.push(polygon);

        // autoFitBounds를 위한 bounds 계산
        if (autoFitBounds) {
          for (const point of outerRing) {
            const { lat, lng } = normalizeLatLng(point);
            const ll = new naver.maps.LatLng(lat, lng);

            if (!bounds) {
              bounds = new naver.maps.LatLngBounds(ll, ll);
            } else {
              bounds.extend(ll);
            }
          }
        }
      }

      // autoFitBounds: bounds의 기하학적 중심 기반
      if (autoFitBounds && bounds) {
        // fitBounds로 모든 폴리곤이 화면에 들어오도록 설정
        // fitBounds는 자동으로 bounds의 중심을 기준으로 지도를 조정함
        mapInstance.fitBounds(bounds, {
          top: 40,
          right: 40,
          bottom: 40,
          left: 40,
        });
      }
    },
    [
      clearPolygon,
      strokeWeight,
      strokeColor,
      strokeOpacity,
      fillColor,
      fillOpacity,
      autoFitBounds,
    ]
  );

  return {
    drawPolygons,
    clearPolygon,
    polygonsRef,
  };
}

export { usePolygonDrawer };
export type { MultiPolygonLatLngLiterals };
