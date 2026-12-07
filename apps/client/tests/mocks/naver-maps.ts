/**
 * naver.maps 최소 스텁 (coordinate, geometry, isInViewport, aggregatePanels 등 테스트용)
 * 사용: naver 의존 테스트에서 beforeAll(() => vi.stubGlobal("naver", createNaverMapsMock()))
 */

function createLatLng(lat: number, lng: number) {
  return {
    lat: () => lat,
    lng: () => lng,
  };
}

class MockLatLng {
  private _lat: number;
  private _lng: number;
  constructor(lat: number, lng: number) {
    this._lat = lat;
    this._lng = lng;
  }
  lat() {
    return this._lat;
  }
  lng() {
    return this._lng;
  }
}

class MockLatLngBounds {
  private _ne: { lat: () => number; lng: () => number };
  private _sw: { lat: () => number; lng: () => number };
  constructor(obj?: {
    north?: number;
    east?: number;
    south?: number;
    west?: number;
  }) {
    const n = obj?.north ?? 38;
    const s = obj?.south ?? 37;
    const e = obj?.east ?? 127;
    const w = obj?.west ?? 126;
    this._ne = createLatLng(n, e) as { lat: () => number; lng: () => number };
    this._sw = createLatLng(s, w) as { lat: () => number; lng: () => number };
  }
  getNE() {
    return this._ne;
  }
  getSW() {
    return this._sw;
  }
  getCenter() {
    return createLatLng(
      (this._ne.lat() + this._sw.lat()) / 2,
      (this._ne.lng() + this._sw.lng()) / 2
    );
  }
}

class MockPointBounds {
  private _minX: number;
  private _maxX: number;
  private _minY: number;
  private _maxY: number;
  constructor(minX: number, minY: number, maxX: number, maxY: number) {
    this._minX = minX;
    this._minY = minY;
    this._maxX = maxX;
    this._maxY = maxY;
  }
  minX() {
    return this._minX;
  }
  maxX() {
    return this._maxX;
  }
  minY() {
    return this._minY;
  }
  maxY() {
    return this._maxY;
  }
}

class MockPolygon {
  private _path: MockLatLng[] | { getArray: () => MockLatLng[] };
  private _area: number;
  constructor(
    path: MockLatLng[] | { getArray: () => MockLatLng[] } = [],
    area = 0
  ) {
    this._path = path;
    this._area = area;
  }
  getPath() {
    return this._path;
  }
  getAreaSize() {
    return this._area;
  }
}

class MockRectangle {
  private _bounds: MockLatLngBounds | MockPointBounds;
  private _area: number;
  constructor(bounds: MockLatLngBounds | MockPointBounds, area = 0) {
    this._bounds = bounds;
    this._area = area;
  }
  getBounds() {
    return this._bounds;
  }
  getAreaSize() {
    return this._area;
  }
}

class MockEllipse {
  private _bounds: MockLatLngBounds | MockPointBounds;
  private _area: number;
  constructor(bounds: MockLatLngBounds | MockPointBounds, area = 0) {
    this._bounds = bounds;
    this._area = area;
  }
  getBounds() {
    return this._bounds;
  }
  getAreaSize() {
    return this._area;
  }
}

function createKVOArrayOfCoords(
  arr: { lat: () => number; lng: () => number }[]
) {
  return {
    getArray: () => arr,
  };
}

export function createNaverMapsMock() {
  return {
    maps: {
      LatLng: MockLatLng,
      LatLngBounds: MockLatLngBounds,
      PointBounds: MockPointBounds,
      Polygon: MockPolygon,
      Rectangle: MockRectangle,
      Ellipse: MockEllipse,
      drawing: {
        DrawingOverlay: class DrawingOverlay {},
      },
    },
    // coordinate/geometry에서 사용하는 생성자/유틸
    _createLatLng: createLatLng,
    _createKVOArrayOfCoords: createKVOArrayOfCoords,
  };
}

export type NaverMapsMock = ReturnType<typeof createNaverMapsMock>;
