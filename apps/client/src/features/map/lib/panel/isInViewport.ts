interface BoundsRange {
  readonly minLat: number;
  readonly maxLat: number;
  readonly minLng: number;
  readonly maxLng: number;
}

const getBoundsRange = (points: naver.maps.LatLng[]): BoundsRange => {
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;

  points.forEach(point => {
    const lat = point.lat();
    const lng = point.lng();

    minLat = Math.min(minLat, lat);
    maxLat = Math.max(maxLat, lat);
    minLng = Math.min(minLng, lng);
    maxLng = Math.max(maxLng, lng);
  });

  return {
    minLat,
    maxLat,
    minLng,
    maxLng,
  };
};

export function getViewportRange(
  viewport: naver.maps.LatLngBounds
): BoundsRange {
  return getBoundsRange([viewport.getSW(), viewport.getNE()]);
}

export function isInViewport(
  viewportRange: BoundsRange,
  polygon: naver.maps.LatLng[]
): boolean {
  if (polygon.length === 0) {
    return false;
  }

  const polygonRange = getBoundsRange(polygon);

  const latOverlaps =
    polygonRange.maxLat >= viewportRange.minLat &&
    polygonRange.minLat <= viewportRange.maxLat;
  const lngOverlaps =
    polygonRange.maxLng >= viewportRange.minLng &&
    polygonRange.minLng <= viewportRange.maxLng;

  return latOverlaps && lngOverlaps;
}
