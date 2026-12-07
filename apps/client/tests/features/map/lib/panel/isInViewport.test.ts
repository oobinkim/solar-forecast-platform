import { beforeAll, describe, expect, it, vi } from "vitest";

import { createNaverMapsMock } from "../../../../mocks/naver-maps";
import { getViewportRange, isInViewport } from "@src/features";

beforeAll(() => {
  vi.stubGlobal("naver", createNaverMapsMock());
});

describe("isInViewport", () => {
  it("polygon.length가 0이면 false", () => {
    expect(
      isInViewport({ minLat: 0, maxLat: 10, minLng: 0, maxLng: 10 }, [])
    ).toBe(false);
  });

  it("latOverlaps: polygon이 viewport와 위도에서 겹치면 true", () => {
    const v = { minLat: 0, maxLat: 10, minLng: 0, maxLng: 10 };
    const poly = [new naver.maps.LatLng(2, 2), new naver.maps.LatLng(8, 8)];
    expect(isInViewport(v, poly)).toBe(true);
  });

  it("latOverlaps: polygon이 viewport 위쪽에 완전히 있으면 false", () => {
    const v = { minLat: 10, maxLat: 20, minLng: 0, maxLng: 10 };
    const poly = [new naver.maps.LatLng(0, 2), new naver.maps.LatLng(5, 8)];
    expect(isInViewport(v, poly)).toBe(false);
  });

  it("latOverlaps: polygon이 viewport 아래쪽에 완전히 있으면 false", () => {
    const v = { minLat: 0, maxLat: 10, minLng: 0, maxLng: 10 };
    const poly = [new naver.maps.LatLng(15, 2), new naver.maps.LatLng(20, 8)];
    expect(isInViewport(v, poly)).toBe(false);
  });

  it("lngOverlaps: polygon이 viewport와 경도에서 겹치면 true", () => {
    const v = { minLat: 0, maxLat: 10, minLng: 0, maxLng: 10 };
    const poly = [new naver.maps.LatLng(2, 2), new naver.maps.LatLng(8, 8)];
    expect(isInViewport(v, poly)).toBe(true);
  });

  it("lngOverlaps: polygon이 viewport 왼쪽에 완전히 있으면 false", () => {
    const v = { minLat: 0, maxLat: 10, minLng: 10, maxLng: 20 };
    const poly = [new naver.maps.LatLng(2, 0), new naver.maps.LatLng(8, 5)];
    expect(isInViewport(v, poly)).toBe(false);
  });

  it("lngOverlaps: polygon이 viewport 오른쪽에 완전히 있으면 false", () => {
    const v = { minLat: 0, maxLat: 10, minLng: 0, maxLng: 10 };
    const poly = [new naver.maps.LatLng(2, 15), new naver.maps.LatLng(8, 20)];
    expect(isInViewport(v, poly)).toBe(false);
  });

  it("latOverlaps와 lngOverlaps 모두 true일 때만 true", () => {
    const v = { minLat: 0, maxLat: 10, minLng: 0, maxLng: 10 };
    const poly = [new naver.maps.LatLng(2, 2), new naver.maps.LatLng(8, 8)];
    expect(isInViewport(v, poly)).toBe(true);
  });
});

describe("getViewportRange", () => {
  it("viewport.getSW(), getNE()로 BoundsRange 반환", () => {
    const b = new naver.maps.LatLngBounds({
      north: 38,
      south: 37,
      east: 128,
      west: 126,
    });
    const r = getViewportRange(b);
    expect(r.minLat).toBe(37);
    expect(r.maxLat).toBe(38);
    expect(r.minLng).toBe(126);
    expect(r.maxLng).toBe(128);
  });
});
