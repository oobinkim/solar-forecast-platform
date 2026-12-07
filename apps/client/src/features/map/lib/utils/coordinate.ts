const METERS_PER_DEGREE_LAT = 111320;

/**
 * LatLngLiteral union 타입을 LatLngObjectLiteral로 정규화
 */
function normalizeLatLng(
  point: naver.maps.LatLngLiteral
): naver.maps.LatLngObjectLiteral {
  if ("lat" in point && "lng" in point) {
    return { lat: point.lat, lng: point.lng };
  }
  if (Array.isArray(point)) {
    return { lat: point[1], lng: point[0] };
  }
  return { lat: point.y, lng: point.x };
}

function toLatLng(literal: naver.maps.LatLngLiteral): naver.maps.LatLng {
  const n = normalizeLatLng(literal);
  return new naver.maps.LatLng(n.lat, n.lng);
}

function extractLat(coord: naver.maps.LatLng | { lat: number }): number {
  if (typeof (coord as naver.maps.LatLng).lat === "function") {
    return (coord as naver.maps.LatLng).lat();
  }
  return (coord as { lat: number }).lat;
}

function extractLng(coord: naver.maps.LatLng | { lng: number }): number {
  if (typeof (coord as naver.maps.LatLng).lng === "function") {
    return (coord as naver.maps.LatLng).lng();
  }
  return (coord as { lng: number }).lng;
}

/**
 * PointBounds를 LatLngBounds로 변환
 */
function convertToBounds(
  rawBounds: naver.maps.LatLngBounds | naver.maps.PointBounds
): naver.maps.LatLngBounds {
  if (rawBounds instanceof naver.maps.LatLngBounds) {
    return rawBounds;
  }
  const pointBounds = rawBounds as naver.maps.PointBounds;
  return new naver.maps.LatLngBounds({
    north: pointBounds.maxY(),
    east: pointBounds.maxX(),
    south: pointBounds.minY(),
    west: pointBounds.minX(),
  } as naver.maps.LatLngBoundsObjectLiteral);
}

/**
 * 위경도 좌표 배열의 평균 중심 계산
 */
function calculateLatLngCenter(
  coords: naver.maps.LatLng[]
): naver.maps.LatLng | null {
  if (coords.length === 0) {
    return null;
  }
  let latSum = 0;
  let lngSum = 0;
  for (const coord of coords) {
    latSum += coord.lat();
    lngSum += coord.lng();
  }
  return new naver.maps.LatLng(latSum / coords.length, lngSum / coords.length);
}

/**
 * 위도에 따른 경도 1도당 미터 계산
 */
function getMetersPerDegreeLng(lat: number): number {
  return METERS_PER_DEGREE_LAT * Math.cos((lat * Math.PI) / 180);
}

/**
 * 위경도 좌표를 미터 단위로 변환
 */
function latLngToMeters(
  point: naver.maps.LatLng,
  origin: naver.maps.LatLng
): { x: number; y: number } {
  const metersPerDegreeLng = getMetersPerDegreeLng(origin.lat());
  return {
    x: (point.lng() - origin.lng()) * metersPerDegreeLng,
    y: (point.lat() - origin.lat()) * METERS_PER_DEGREE_LAT,
  };
}

/**
 * 미터 단위를 위경도 좌표로 변환
 */
function metersToLatLng(
  point: { x: number; y: number },
  origin: naver.maps.LatLng
): naver.maps.LatLng {
  const metersPerDegreeLng = getMetersPerDegreeLng(origin.lat());
  return new naver.maps.LatLng(
    origin.lat() + point.y / METERS_PER_DEGREE_LAT,
    origin.lng() + point.x / metersPerDegreeLng
  );
}

/**
 * 점을 중심으로 회전
 */
function rotatePoint(
  point: { x: number; y: number },
  center: { x: number; y: number },
  angleRad: number
): { x: number; y: number } {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos,
  };
}

/**
 * 위경도 점을 중심으로 회전
 */
function rotateLatLngPoint(
  point: naver.maps.LatLng,
  center: naver.maps.LatLng,
  angleDegrees: number
): naver.maps.LatLng {
  const angleRad = (angleDegrees * Math.PI) / 180;
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  const dx = point.lng() - center.lng();
  const dy = point.lat() - center.lat();
  return new naver.maps.LatLng(
    center.lat() + dx * sin + dy * cos,
    center.lng() + dx * cos - dy * sin
  );
}

/**
 * 도형의 중심 좌표 계산
 */
function getShapeCenter(
  shape: naver.maps.drawing.DrawingOverlay
): naver.maps.LatLng | null {
  const overlay = shape as unknown;
  if (overlay instanceof naver.maps.Polygon) {
    const polygon = overlay as naver.maps.Polygon;
    const path = polygon.getPath();
    const coords = Array.isArray(path) ? path : path.getArray();
    if (coords.length === 0) {
      return null;
    }
    return calculateLatLngCenter(coords as naver.maps.LatLng[]);
  }
  if (
    overlay instanceof naver.maps.Rectangle ||
    overlay instanceof naver.maps.Ellipse
  ) {
    const bounded = overlay as naver.maps.Rectangle | naver.maps.Ellipse;
    const bounds = convertToBounds(bounded.getBounds());
    return bounds.getCenter();
  }
  return null;
}

/**
 * 도형의 좌표 배열을 가져옴
 */
function getPolygonCoords(
  shape: naver.maps.drawing.DrawingOverlay
): naver.maps.LatLng[] | null {
  const overlay = shape as unknown;
  if (overlay instanceof naver.maps.Polygon) {
    const polygon = overlay as naver.maps.Polygon;
    const path = polygon.getPath();
    const coords = Array.isArray(path) ? path : path.getArray();
    return coords.map((c: naver.maps.Coord) => c as naver.maps.LatLng);
  }
  if (overlay instanceof naver.maps.Rectangle) {
    const rectangle = overlay as naver.maps.Rectangle;
    const bounds = convertToBounds(rectangle.getBounds());
    const ne = bounds.getNE();
    const sw = bounds.getSW();
    return [
      new naver.maps.LatLng(ne.lat(), sw.lng()),
      ne,
      new naver.maps.LatLng(sw.lat(), ne.lng()),
      sw,
    ];
  }
  if (overlay instanceof naver.maps.Ellipse) {
    const ellipse = overlay as naver.maps.Ellipse;
    const bounds = convertToBounds(ellipse.getBounds());
    const center = bounds.getCenter();
    const ne = bounds.getNE();
    const sw = bounds.getSW();
    const radiusX = (ne.lng() - sw.lng()) / 2;
    const radiusY = (ne.lat() - sw.lat()) / 2;
    const segments = 64;
    const coords: naver.maps.LatLng[] = [];
    for (let i = 0; i < segments; i++) {
      const angle = (i / segments) * 2 * Math.PI;
      const lat = center.lat() + radiusY * Math.sin(angle);
      const lng = center.lng() + radiusX * Math.cos(angle);
      coords.push(new naver.maps.LatLng(lat, lng));
    }
    coords.push(coords[0]);
    return coords;
  }
  return null;
}

/**
 * 경로 배열을 가져옴 (Polygon 또는 KVO 배열 처리)
 */
function getPathArray(
  path: naver.maps.ArrayOfCoords | naver.maps.KVOArrayOfCoords
): naver.maps.Coord[] {
  if (Array.isArray(path)) {
    return path;
  }
  return path.getArray();
}

/**
 * 폴리곤의 중심 좌표 계산
 */
function getPolygonCenter(path: naver.maps.Coord[]): naver.maps.LatLng | null {
  return calculateLatLngCenter(path as naver.maps.LatLng[]);
}

export {
  METERS_PER_DEGREE_LAT,
  normalizeLatLng,
  toLatLng,
  extractLat,
  extractLng,
  getMetersPerDegreeLng,
  latLngToMeters,
  metersToLatLng,
  rotatePoint,
  rotateLatLngPoint,
  getShapeCenter,
  getPolygonCoords,
  getPathArray,
  getPolygonCenter,
  convertToBounds,
  calculateLatLngCenter,
};
