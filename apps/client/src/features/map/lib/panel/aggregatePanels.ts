import type {
  AggregatedPanel,
  LODLevel,
  LODPanelData,
  PanelLayoutResult,
  PanelPosition,
} from "../../model";
import { insetPolygon } from "../utils";

import { LOD_HIGH, LOD_MEDIUM } from "./lodConstants";

// Row 내 패널 간 X축 간격이 이 값(미터) 이상이면 segment 분리
const ROW_SEGMENT_GAP_THRESHOLD_METERS = 5;

const cross = (
  o: naver.maps.LatLng,
  a: naver.maps.LatLng,
  b: naver.maps.LatLng
): number => {
  return (
    (a.lng() - o.lng()) * (b.lat() - o.lat()) -
    (a.lat() - o.lat()) * (b.lng() - o.lng())
  );
};

const buildBounds = (points: naver.maps.LatLng[]): naver.maps.LatLng[] => {
  if (points.length <= 3) {
    return points;
  }

  const sorted = [...points].sort((a, b) => {
    const latDiff = a.lat() - b.lat();
    return latDiff !== 0 ? latDiff : a.lng() - b.lng();
  });

  const lower: naver.maps.LatLng[] = [];
  for (const point of sorted) {
    while (
      lower.length >= 2 &&
      cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0
    ) {
      lower.pop();
    }
    lower.push(point);
  }

  const upper: naver.maps.LatLng[] = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const point = sorted[i];
    while (
      upper.length >= 2 &&
      cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0
    ) {
      upper.pop();
    }
    upper.push(point);
  }

  lower.pop();
  upper.pop();

  return [...lower, ...upper];
};

const createAggregatedPanel = (
  panels: PanelPosition[],
  rowId?: number
): AggregatedPanel | null => {
  if (panels.length === 0) {
    return null;
  }

  const points = panels.flatMap(panel => panel.corners);

  return {
    bounds: buildBounds(points),
    panelCount: panels.length,
    rowId,
  };
};

/**
 * Row 내 패널들을 X축 간격 기준으로 segment 분리
 * 패널 간 gap이 threshold 이상이면 별도 집계 도형으로 분리
 */
const splitRowByGap = (
  panels: PanelPosition[],
  rowId?: number
): AggregatedPanel[] => {
  if (panels.length === 0) return [];

  // X축(경도) 기준 정렬
  const sorted = [...panels].sort((a, b) => a.center.lng() - b.center.lng());

  const segments: PanelPosition[][] = [];
  let currentSegment: PanelPosition[] = [sorted[0]];

  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];

    // 이전 패널의 오른쪽 끝과 현재 패널의 왼쪽 끝 사이 거리 계산 (대략)
    const gap = Math.abs(curr.center.lng() - prev.center.lng());

    // gap이 threshold 이상이면 segment 분리
    // 111000: 경도 1도당 m의 위도별 근사(약 111km, 적도 기준)
    if (gap > ROW_SEGMENT_GAP_THRESHOLD_METERS / 111000) {
      segments.push(currentSegment);
      currentSegment = [curr];
    } else {
      currentSegment.push(curr);
    }
  }

  if (currentSegment.length > 0) {
    segments.push(currentSegment);
  }

  return segments
    .map(seg => createAggregatedPanel(seg, rowId))
    .filter((panel): panel is AggregatedPanel => panel !== null);
};

export function aggregatePanels(
  panelLayoutResult: PanelLayoutResult,
  level: LODLevel
): LODPanelData {
  if (level === LOD_HIGH) {
    return {
      level,
      individualPanels: panelLayoutResult.panels,
    };
  }

  if (level === LOD_MEDIUM) {
    const panelsByRow = new Map<number, PanelPosition[]>();

    panelLayoutResult.panels.forEach(panel => {
      const existing = panelsByRow.get(panel.rowId) ?? [];
      existing.push(panel);
      panelsByRow.set(panel.rowId, existing);
    });

    // Row별 집계하되 gap이 크면 segment 분리
    const rowPanels = panelLayoutResult.rowDetails.flatMap(row => {
      const panels = panelsByRow.get(row.rowId) ?? [];
      return splitRowByGap(panels, row.rowId);
    });

    if (import.meta.env.DEV) {
      console.debug("[LOD MEDIUM] Row panels:", {
        totalRows: panelLayoutResult.rowDetails.length,
        aggregatedShapes: rowPanels.length,
      });
    }

    return {
      level,
      rowPanels,
    };
  }

  // LOW level: 원본 폴리곤의 outer ring을 직접 사용 (별도 계산 불필요)
  if (panelLayoutResult.originalPolygons) {
    const fullPanels: AggregatedPanel[] =
      panelLayoutResult.originalPolygons.map((rings, index) => {
        const outerRing = rings[0];
        const panelsInPolygon = panelLayoutResult.panels.filter(
          panel => (panel.polygonIndex ?? 0) === index
        );

        return {
          bounds: insetPolygon(outerRing, 0.02),
          panelCount: panelsInPolygon.length,
        };
      });

    if (import.meta.env.DEV) {
      console.debug("[LOD LOW] Using original polygon outer rings:", {
        polygonCount: panelLayoutResult.originalPolygons.length,
        aggregatedShapes: fullPanels.length,
      });
    }

    return {
      level,
      fullPanels,
    };
  }

  // Fallback: originalPolygons가 없는 경우 기존 방식 사용
  const panelsByPolygon = new Map<number, PanelPosition[]>();

  panelLayoutResult.panels.forEach(panel => {
    const polygonIndex = panel.polygonIndex ?? 0;
    const existing = panelsByPolygon.get(polygonIndex) ?? [];
    existing.push(panel);
    panelsByPolygon.set(polygonIndex, existing);
  });

  const fullPanels = Array.from(panelsByPolygon.values())
    .map(panels => createAggregatedPanel(panels))
    .filter((panel): panel is AggregatedPanel => panel !== null);

  if (import.meta.env.DEV) {
    console.debug("[LOD LOW] Fallback to convex hull:", {
      uniquePolygonIndexes: panelsByPolygon.size,
      aggregatedShapes: fullPanels.length,
    });
  }

  return {
    level,
    fullPanels,
  };
}
