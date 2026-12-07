import type {
  PanelConfig,
  PanelPosition,
  PanelLayoutResult,
} from "../../model";

import {
  latLngToMeters,
  metersToLatLng,
  rotatePoint,
  findLongestEdge,
  getPolygonBounds,
  isPanelInsideRings,
  getPanelCorners,
  getXIntervalsAtY,
} from "../utils";

type PolygonRings = naver.maps.LatLng[][];
type MeterPoint = { x: number; y: number };
type MeterRing = MeterPoint[];

function calculatePanelLayoutForPolygon(
  rings: PolygonRings,
  config: PanelConfig,
  polygonIndex: number
): PanelLayoutResult {
  // rings가 없거나 outer ring가 3점 미만이면 폴백
  if (!rings || rings.length === 0 || rings[0].length < 3) {
    return {
      panels: [],
      totalPanels: 0,
      rows: 0,
      columns: 0,
      orientation: 0,
      rowDetails: [],
    };
  }

  // 원본 좌표 기준으로 좌표계를 미터로 변환 (origin은 outer ring의 첫 점)
  const origin = rings[0][0];

  // 모든 링(outer + holes)을 미터 좌표로 변환
  const ringsMeters: MeterRing[] = rings.map(ring =>
    ring.map(coord => latLngToMeters(coord, origin))
  );

  // 기준 방향(가장 긴 변)은 outer ring에서만 뽑는 게 일반적(holes는 무시)
  const edgeAngle =
    config.layoutAngleDeg != null
      ? (config.layoutAngleDeg * Math.PI) / 180
      : findLongestEdge(ringsMeters[0]).angle;
  const rotationAngle = -edgeAngle;

  // 중심점도 outer ring 기준으로 잡음(holes 포함 bounds를 원하면 rings 전체로 확장 가능)
  const bounds = getPolygonBounds(ringsMeters[0]);
  const polygonCenter = { x: bounds.centerX, y: bounds.centerY };

  // 모든 링을 동일한 기준으로 회전
  const rotatedRings: MeterRing[] = ringsMeters.map(ring =>
    ring.map(p => rotatePoint(p, polygonCenter, rotationAngle))
  );

  /**
   * 패널 간격을 미터로 변환
   * - gapM: 열(좌우) 간격
   * - rowGapM: 행(상하) 간격
   */
  const panelWidthM = config.widthMm / 1000;
  const panelHeightM = config.heightMm / 1000;
  const gapM = (config.gapMm ?? 10) / 1000;
  const rowGapM = (config.rowGapMm ?? 1200) / 1000;
  const paddingM = (config.modulePaddingMm ?? 0) / 1000;

  const panelPitchX = panelWidthM + gapM + paddingM;
  const panelPitchY = panelHeightM + rowGapM + paddingM;

  // rows/cols는 회전된 outer ring의 bounds를 기준으로 잡음
  const rotatedBounds = getPolygonBounds(rotatedRings[0]);
  const availableWidth = rotatedBounds.maxX - rotatedBounds.minX;
  const availableHeight = rotatedBounds.maxY - rotatedBounds.minY;

  const maxCols = Math.floor((availableWidth + gapM) / panelPitchX);
  const maxRows = Math.floor((availableHeight + rowGapM) / panelPitchY);

  const panels: PanelPosition[] = [];
  const startX = rotatedBounds.minX + panelWidthM / 2;
  const startY = rotatedBounds.minY + panelHeightM / 2;
  const rowCounts = new Map<number, number>();

  // 패널 코너(로컬)는 패널마다 동일하므로 1회만 계산
  // - rotatedRings(회전 좌표계)에서는 패널이 축정렬(axis-aligned) 상태이므로 그대로 사용 가능
  const localCorners = getPanelCorners(panelWidthM, panelHeightM);

  const halfW = panelWidthM / 2;
  const boundarySetback = config.boundarySetbackM ?? 0.15;

  const maintenanceInterval = config.maintenanceRowInterval ?? 0;
  for (let row = 0; row < maxRows; row++) {
    if (maintenanceInterval > 0 && (row + 1) % maintenanceInterval === 0) continue;
    const rowY = startY + row * panelPitchY;

    // 이 rowY에서 폴리곤(outer + holes)이 차지하는 X 구간(다중)을 계산
    // - getXIntervalsAtY는 링 전체를 even-odd로 처리하도록 구현돼 있어야 함
    const intervals = getXIntervalsAtY(rotatedRings, rowY);
    if (intervals.length === 0) continue;

    for (const { startX: segStartX, endX: segEndX } of intervals) {
      // 패널이 완전히 들어가려면 중심 X는 [segStartX + halfW, segEndX - halfW] 안이어야 함
      const minXAllowed = segStartX + halfW + boundarySetback;
      const maxXAllowed = segEndX - halfW - boundarySetback;
      if (minXAllowed > maxXAllowed) continue;

      let colStart = Math.ceil((minXAllowed - startX) / panelPitchX);
      let colEnd = Math.floor((maxXAllowed - startX) / panelPitchX);

      colStart = Math.max(0, colStart);
      colEnd = Math.min(maxCols - 1, colEnd);
      if (colStart > colEnd) continue;

      for (let col = colStart; col <= colEnd; col++) {
        const panelCenterRotated = {
          x: startX + col * panelPitchX,
          y: rowY,
        };

        // 홀 포함 판정: 링 전체(outer + holes)를 대상으로 “완전히 내부”인지 확인
        // - rotatedRings 좌표계에서는 패널이 축정렬 상태이므로 angle=0 fast path로 검사 가능
        if (
          isPanelInsideRings(
            panelCenterRotated,
            panelWidthM,
            panelHeightM,
            0,
            rotatedRings
          )
        ) {
          // 중심을 원래 각도로 역회전
          const panelCenterOriginal = rotatePoint(
            panelCenterRotated,
            polygonCenter,
            -rotationAngle
          );
          const centerLatLng = metersToLatLng(panelCenterOriginal, origin);

          // 코너도 "회전 좌표계 코너 → 원본으로 역회전" 방식으로 생성
          // - 검사(회전좌표계 axis-aligned)와 결과 코너가 1:1로 일치하도록 보장
          // - 기존처럼 (원본 중심 + localCorner를 longestEdge.angle로 회전) 방식은
          //   좌표계/각도 혼동으로 불일치가 나기 쉬워 이 방식이 안전함
          const corners = localCorners.map(cornerLocal => {
            // 회전 좌표계에서의 코너(축정렬 패널 코너)
            const cornerRotated = {
              x: panelCenterRotated.x + cornerLocal.x,
              y: panelCenterRotated.y + cornerLocal.y,
            };

            // 원본 좌표계로 역회전
            const cornerOriginal = rotatePoint(
              cornerRotated,
              polygonCenter,
              -rotationAngle
            );

            return metersToLatLng(cornerOriginal, origin);
          });

          panels.push({
            center: centerLatLng,
            corners,
            rowId: row,
            colId: col,
            angle: edgeAngle, // 최종 그리기(기울기)에서 사용할 패널 방향
            polygonIndex,
          });

          rowCounts.set(row, (rowCounts.get(row) ?? 0) + 1);
        }
      }
    }
  }

  const rowDetails = Array.from(rowCounts.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([rowId, panelCount]) => ({ rowId, panelCount }));

  const actualRows =
    rowDetails.length === 0 ? 0 : Math.max(...rowDetails.map(r => r.rowId)) + 1;

  return {
    panels,
    totalPanels: panels.length,
    rows: actualRows,
    columns: maxCols,
    orientation: (edgeAngle * 180) / Math.PI,
    rowDetails,
  };
}

type MultiPolygonRings = PolygonRings[];

/**
 * polygons: 각 원소가 "폴리곤(= 링들)"인 배열
 * - polygons[i] = [outerRing, holeRing1, holeRing2, ...]
 */
function calculatePanelLayout(
  polygons: MultiPolygonRings,
  config: PanelConfig
): PanelLayoutResult {
  if (!polygons || polygons.length === 0) {
    return {
      panels: [],
      totalPanels: 0,
      rows: 0,
      columns: 0,
      orientation: 0,
      rowDetails: [],
    };
  }

  const allPanels: PanelPosition[] = [];
  let totalRows = 0;
  let maxCols = 0;
  const allRowDetails: Array<{ rowId: number; panelCount: number }> = [];

  polygons.forEach((rings, index) => {
    const result = calculatePanelLayoutForPolygon(rings, config, index);

    // rowId 충돌 방지 오프셋 + polygonIndex 보장
    const adjustedPanels: PanelPosition[] = result.panels.map(panel => {
      return {
        center: panel.center,
        corners: panel.corners,
        rowId: panel.rowId + index * 100,
        colId: panel.colId,
        angle: panel.angle,
        polygonIndex: index, // 명시적으로 외부 index 부여
      } as PanelPosition;
    });
    allPanels.push(...adjustedPanels);

    totalRows = Math.max(totalRows, result.rows);
    maxCols = Math.max(maxCols, result.columns);

    const adjustedRowDetails = result.rowDetails.map(detail => ({
      rowId: detail.rowId + index * 100,
      panelCount: detail.panelCount,
    }));
    allRowDetails.push(...adjustedRowDetails);
  });

  return {
    panels: allPanels,
    totalPanels: allPanels.length,
    rows: totalRows,
    columns: maxCols,
    orientation: 0,
    rowDetails: allRowDetails,
    originalPolygons: polygons,
  };
}

export { calculatePanelLayout };
