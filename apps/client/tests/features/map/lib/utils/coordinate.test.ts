import { beforeAll, describe, expect, it, vi } from "vitest";

import { createNaverMapsMock } from "../../../../mocks/naver-maps";
import {
  convertToBounds,
  extractLat,
  extractLng,
  getPathArray,
  getPolygonCoords,
  getShapeCenter,
  normalizeLatLng,
} from "@src/features";

beforeAll(() => {
  vi.stubGlobal("naver", createNaverMapsMock());
});

describe("normalizeLatLng", () => {
  it("{ lat, lng }이면 그대로 { lat, lng }를 반환한다", () => {
    expect(normalizeLatLng({ lat: 37.5, lng: 127.0 })).toEqual({
      lat: 37.5,
      lng: 127.0,
    });
  });

  it("[lng, lat] 배열이면 { lat: [1], lng: [0] }을 반환한다", () => {
    expect(normalizeLatLng([127.0, 37.5])).toEqual({ lat: 37.5, lng: 127.0 });
  });

  it("{ x, y }이면 { lat: y, lng: x }를 반환한다", () => {
    expect(
      normalizeLatLng({ x: 127.0, y: 37.5 } as naver.maps.LatLngLiteral)
    ).toEqual({
      lat: 37.5,
      lng: 127.0,
    });
  });
});

describe("extractLat", () => {
  it("coord.lat이 함수면 lat() 반환값을 쓴다", () => {
    const c = new naver.maps.LatLng(37.5, 127.0);
    expect(extractLat(c)).toBe(37.5);
  });

  it("coord.lat이 number면 .lat을 쓴다", () => {
    expect(extractLat({ lat: 37.5 })).toBe(37.5);
  });
});

describe("extractLng", () => {
  it("coord.lng이 함수면 lng() 반환값을 쓴다", () => {
    const c = new naver.maps.LatLng(37.5, 127.0);
    expect(extractLng(c)).toBe(127.0);
  });

  it("coord.lng이 number면 .lng을 쓴다", () => {
    expect(extractLng({ lng: 127.0 })).toBe(127.0);
  });
});

describe("convertToBounds", () => {
  it("LatLngBounds이면 그대로 반환한다", () => {
    const b = new naver.maps.LatLngBounds({
      north: 38,
      south: 37,
      east: 128,
      west: 126,
    });
    expect(convertToBounds(b)).toBe(b);
  });

  it("PointBounds이면 LatLngBounds로 변환한다 (north=maxY, east=maxX, south=minY, west=minX)", () => {
    const pb = new naver.maps.PointBounds(10, 20, 30, 40); // minX, minY, maxX, maxY
    const out = convertToBounds(pb);
    expect(out).toBeInstanceOf(naver.maps.LatLngBounds);
    expect(out.getNE().lat()).toBe(40);
    expect(out.getNE().lng()).toBe(30);
    expect(out.getSW().lat()).toBe(20);
    expect(out.getSW().lng()).toBe(10);
  });
});

describe("getShapeCenter", () => {
  it("Polygon(path 배열)이면 꼭짓점 평균 중심을 반환한다", () => {
    const ll1 = new naver.maps.LatLng(37, 126);
    const ll2 = new naver.maps.LatLng(38, 127);
    const ll3 = new naver.maps.LatLng(37.5, 127.5);
    const p = new naver.maps.Polygon([ll1, ll2, ll3]);
    const c = getShapeCenter(p as unknown as naver.maps.drawing.DrawingOverlay);
    expect(c).not.toBeNull();
    expect((c as { lat: () => number }).lat()).toBeCloseTo(
      (37 + 38 + 37.5) / 3
    );
    expect((c as { lng: () => number }).lng()).toBeCloseTo(
      (126 + 127 + 127.5) / 3
    );
  });

  it("Polygon(path getArray)이면 꼭짓점 평균 중심을 반환한다", () => {
    const ll1 = new naver.maps.LatLng(37, 126);
    const ll2 = new naver.maps.LatLng(38, 127);
    const p = new naver.maps.Polygon({ getArray: () => [ll1, ll2] });
    const c = getShapeCenter(p as unknown as naver.maps.drawing.DrawingOverlay);
    expect(c).not.toBeNull();
    expect((c as { lat: () => number }).lat()).toBeCloseTo(37.5);
    expect((c as { lng: () => number }).lng()).toBeCloseTo(126.5);
  });

  it("Polygon path가 비어 있으면 null을 반환한다", () => {
    const p = new naver.maps.Polygon([]);
    const c = getShapeCenter(p as unknown as naver.maps.drawing.DrawingOverlay);
    expect(c).toBeNull();
  });

  it("Rectangle이면 getBounds().getCenter()를 반환한다", () => {
    const b = new naver.maps.LatLngBounds({
      north: 38,
      south: 37,
      east: 128,
      west: 126,
    });
    const r = new naver.maps.Rectangle(b);
    const c = getShapeCenter(r as unknown as naver.maps.drawing.DrawingOverlay);
    expect(c).not.toBeNull();
    expect((c as { lat: () => number }).lat()).toBeCloseTo(37.5);
    expect((c as { lng: () => number }).lng()).toBeCloseTo(127);
  });

  it("Ellipse이면 getBounds().getCenter()를 반환한다", () => {
    const b = new naver.maps.LatLngBounds({
      north: 38,
      south: 37,
      east: 128,
      west: 126,
    });
    const e = new naver.maps.Ellipse(b);
    const c = getShapeCenter(e as unknown as naver.maps.drawing.DrawingOverlay);
    expect(c).not.toBeNull();
    expect((c as { lat: () => number }).lat()).toBeCloseTo(37.5);
    expect((c as { lng: () => number }).lng()).toBeCloseTo(127);
  });
});

describe("getPolygonCoords", () => {
  it("Polygon이면 getPath() 배열을 반환한다", () => {
    const ll1 = new naver.maps.LatLng(37, 126);
    const ll2 = new naver.maps.LatLng(38, 127);
    const p = new naver.maps.Polygon([ll1, ll2]);
    const coords = getPolygonCoords(
      p as unknown as naver.maps.drawing.DrawingOverlay
    );
    expect(coords).toHaveLength(2);
  });

  it("Rectangle이면 네 꼭짓점 [sw-nl, ne, ne-sl, sw]을 반환한다", () => {
    const b = new naver.maps.LatLngBounds({
      north: 38,
      south: 37,
      east: 128,
      west: 126,
    });
    const r = new naver.maps.Rectangle(b);
    const coords = getPolygonCoords(
      r as unknown as naver.maps.drawing.DrawingOverlay
    );
    expect(coords).toHaveLength(4);
    expect(coords![0].lat()).toBeCloseTo(38);
    expect(coords![0].lng()).toBeCloseTo(126);
  });

  it("Ellipse이면 세그먼트 좌표 배열을 반환한다", () => {
    const b = new naver.maps.LatLngBounds({
      north: 38,
      south: 37,
      east: 128,
      west: 126,
    });
    const e = new naver.maps.Ellipse(b);
    const coords = getPolygonCoords(
      e as unknown as naver.maps.drawing.DrawingOverlay
    );
    expect(coords).not.toBeNull();
    expect((coords as naver.maps.LatLng[]).length).toBeGreaterThanOrEqual(64);
  });
});

describe("getPathArray", () => {
  it("배열이면 그대로 반환한다", () => {
    const arr = [
      new naver.maps.LatLng(37, 126),
      new naver.maps.LatLng(38, 127),
    ];
    expect(getPathArray(arr)).toEqual(arr);
  });

  it("KVO getArray가 있으면 getArray()를 반환한다", () => {
    const arr = [
      new naver.maps.LatLng(37, 126),
      new naver.maps.LatLng(38, 127),
    ];
    const kvo = { getArray: () => arr };
    expect(getPathArray(kvo)).toEqual(arr);
  });
});
