import { latLngToMeters, rotatePoint } from "./coordinate";

type Point = { x: number; y: number };
type Ring = Point[];

function rayCrossingCount(point: Point, ring: Ring): number {
  let count = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i].x;
    const yi = ring[i].y;
    const xj = ring[j].x;
    const yj = ring[j].y;
    if (yj === yi) continue;
    const intersect =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi;
    if (intersect) count += 1;
  }
  return count;
}

function isPointInRings(point: Point, rings: Ring[]): boolean {
  const total =
    rings.reduce((sum, ring) => sum + rayCrossingCount(point, ring), 0) % 2;
  return total === 1;
}

function isPointInPolygon(point: Point, polygon: Point[]): boolean {
  return isPointInRings(point, [polygon]);
}

/**
 * 패널의 4개 코너 좌표 계산 (로컬 좌표계 기준)
 */
function getPanelCorners(
  panelWidthM: number,
  panelHeightM: number
): { x: number; y: number }[] {
  const halfWidth = panelWidthM / 2;
  const halfHeight = panelHeightM / 2;
  return [
    { x: -halfWidth, y: -halfHeight },
    { x: halfWidth, y: -halfHeight },
    { x: halfWidth, y: halfHeight },
    { x: -halfWidth, y: halfHeight },
  ];
}

function isPanelInsidePolygon(
  panelCenter: Point,
  panelWidthM: number,
  panelHeightM: number,
  angle: number,
  polygon: Point[]
): boolean {
  return isPanelInsideRings(panelCenter, panelWidthM, panelHeightM, angle, [
    polygon,
  ]);
}

/**
 * 폴리곤의 가장 긴 엣지 찾기
 */
function findLongestEdge(polygon: { x: number; y: number }[]): {
  angle: number;
  length: number;
} {
  let maxLength = 0;
  let maxAngle = 0;

  for (let i = 0; i < polygon.length; i++) {
    const p1 = polygon[i];
    const p2 = polygon[(i + 1) % polygon.length];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const length = Math.sqrt(dx * dx + dy * dy);

    if (length > maxLength) {
      maxLength = length;
      maxAngle = Math.atan2(dy, dx);
    }
  }

  return { angle: maxAngle, length: maxLength };
}

function getPolygonBounds(polygon: Point[]): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  centerX: number;
  centerY: number;
} {
  if (polygon.length === 0) {
    return {
      minX: Infinity,
      minY: Infinity,
      maxX: -Infinity,
      maxY: -Infinity,
      centerX: NaN,
      centerY: NaN,
    };
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of polygon) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }
  return {
    minX,
    minY,
    maxX,
    maxY,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
  };
}

/**
 * 도형의 면적 계산
 */
function getShapeArea(shape: naver.maps.drawing.DrawingOverlay): number | null {
  const overlay = shape as unknown;
  if (overlay instanceof naver.maps.Polygon) {
    return overlay.getAreaSize();
  }
  if (overlay instanceof naver.maps.Rectangle) {
    return overlay.getAreaSize();
  }
  if (overlay instanceof naver.maps.Ellipse) {
    return overlay.getAreaSize();
  }
  return null;
}

/**
 * 위경도 배열을 미터 단위 배열로 변환
 */
function latLngToMetersArray(
  coords: naver.maps.LatLng[],
  origin: naver.maps.LatLng
): { x: number; y: number }[] {
  return coords.map(coord => latLngToMeters(coord, origin));
}

/**
 * 패널이 링(outer + holes) 내부에 "완전히" 있는지 확인
 * - angle === 0 fast path 포함
 */
function isPanelInsideRings(
  panelCenter: Point,
  panelWidthM: number,
  panelHeightM: number,
  angle: number,
  rings: Ring[]
): boolean {
  const halfW = panelWidthM / 2;
  const halfH = panelHeightM / 2;

  if (angle === 0) {
    const cx = panelCenter.x;
    const cy = panelCenter.y;

    return (
      isPointInRings({ x: cx - halfW, y: cy - halfH }, rings) &&
      isPointInRings({ x: cx + halfW, y: cy - halfH }, rings) &&
      isPointInRings({ x: cx + halfW, y: cy + halfH }, rings) &&
      isPointInRings({ x: cx - halfW, y: cy + halfH }, rings)
    );
  }

  const corners = getPanelCorners(panelWidthM, panelHeightM);
  for (const corner of corners) {
    const rotated = rotatePoint(corner, { x: 0, y: 0 }, angle);
    const worldCorner = {
      x: panelCenter.x + rotated.x,
      y: panelCenter.y + rotated.y,
    };
    if (!isPointInRings(worldCorner, rings)) return false;
  }
  return true;
}

/**
 * rowY(수평선)와 폴리곤(여러 링 가능)의 교차 X값을 이용해
 * 내부 구간들을 [startX, endX] 배열로 반환
 *
 * - 오목 폴리곤: 다중 구간 반환 (예: [x0,x1], [x2,x3] ...)
 * - 홀(outer + holes): polyRings에 모든 링을 넣으면 even-odd 규칙으로 자연스럽게 구간이 분리됨
 * - 교차점이 2개 미만이면 [] 반환
 * - Vertex 중복 카운팅 방지: y1 < y <= y2 조건 사용
 */
function getXIntervalsAtY(
  rings: Ring[],
  y: number
): Array<{ startX: number; endX: number }> {
  const xs: number[] = [];

  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const x1 = ring[j].x;
      const y1 = ring[j].y;
      const x2 = ring[i].x;
      const y2 = ring[i].y;

      if (y2 === y1) continue;
      // Vertex 중복 카운팅 방지: y1 < y <= y2 또는 y2 < y <= y1 조건 사용
      if ((y1 < y && y <= y2) || (y2 < y && y <= y1)) {
        const x = ((x2 - x1) * (y - y1)) / (y2 - y1) + x1;
        xs.push(x);
      }
    }
  }

  if (xs.length < 2) {
    return [];
  }

  xs.sort((a, b) => a - b);

  // 교차점을 2개씩 묶어 내부 구간 생성: [x0,x1], [x2,x3], ...
  const intervals: Array<{ startX: number; endX: number }> = [];
  for (let k = 0; k + 1 < xs.length; k += 2) {
    const startX = xs[k];
    const endX = xs[k + 1];
    if (startX === endX) {
      continue;
    }
    intervals.push(
      startX < endX ? { startX, endX } : { startX: endX, endX: startX }
    );
  }

  // 혹시 모를 겹침/인접 구간 병합(홀/복잡 폴리곤 대비)
  intervals.sort((a, b) => a.startX - b.startX);
  const merged: Array<{ startX: number; endX: number }> = [];
  for (const cur of intervals) {
    const last = merged[merged.length - 1];
    if (!last) {
      merged.push(cur);
      continue;
    }
    if (cur.startX <= last.endX) {
      last.endX = Math.max(last.endX, cur.endX);
    } else {
      merged.push(cur);
    }
  }

  return merged;
}

/**
 * 폴리곤을 안쪽으로 축소 (inset)
 * @param polygon 원본 폴리곤 좌표 배열
 * @param insetRatio 축소 비율 (0.0 ~ 1.0, 기본값 0.02 = 2%)
 * @returns 축소된 폴리곤 좌표 배열
 */
function insetPolygon(
  polygon: naver.maps.LatLng[],
  insetRatio = 0.02
): naver.maps.LatLng[] {
  if (polygon.length < 3) return polygon;
  insetRatio = Math.max(0, Math.min(1, insetRatio ?? 0.02));

  let centerLat = 0;
  let centerLng = 0;
  for (const point of polygon) {
    centerLat += point.lat();
    centerLng += point.lng();
  }
  centerLat /= polygon.length;
  centerLng /= polygon.length;

  return polygon.map(point => {
    const lat = point.lat();
    const lng = point.lng();

    const newLat = centerLat + (lat - centerLat) * (1 - insetRatio);
    const newLng = centerLng + (lng - centerLng) * (1 - insetRatio);

    return new naver.maps.LatLng(newLat, newLng);
  });
}

export {
  isPointInPolygon,
  isPanelInsidePolygon,
  findLongestEdge,
  getPolygonBounds,
  getShapeArea,
  latLngToMetersArray,
  getPanelCorners,
  getXIntervalsAtY,
  isPointInRings,
  isPanelInsideRings,
  insetPolygon,
};
