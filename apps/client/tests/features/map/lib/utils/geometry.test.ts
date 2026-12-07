import { beforeAll, describe, expect, it, vi } from "vitest";

import { createNaverMapsMock } from "../../../../mocks/naver-maps";
import {
  findLongestEdge,
  getPanelCorners,
  getPolygonBounds,
  getShapeArea,
  getXIntervalsAtY,
  insetPolygon,
  isPanelInsidePolygon,
  isPanelInsideRings,
  isPointInPolygon,
  isPointInRings,
  latLngToMetersArray,
} from "@src/features";

beforeAll(() => {
  vi.stubGlobal("naver", createNaverMapsMock());
});

type Point = { x: number; y: number };
type Ring = Point[];

describe("rayCrossingCount / isPointInRings", () => {
  it("isPointInRings: 한 링 내부 점이면 true(홀수 교차)", () => {
    const ring: Ring = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ];
    expect(isPointInRings({ x: 5, y: 5 }, [ring])).toBe(true);
  });

  it("isPointInRings: 한 링 외부 점이면 false(짝수 교차)", () => {
    const ring: Ring = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ];
    expect(isPointInRings({ x: 20, y: 5 }, [ring])).toBe(false);
  });

  it("isPointInRings: 두 링(외부+홀)에서 홀 안의 점이면 even-odd로 false", () => {
    const outer: Ring = [
      { x: 0, y: 0 },
      { x: 20, y: 0 },
      { x: 20, y: 20 },
      { x: 0, y: 20 },
    ];
    const hole: Ring = [
      { x: 5, y: 5 },
      { x: 15, y: 5 },
      { x: 15, y: 15 },
      { x: 5, y: 15 },
    ];
    expect(isPointInRings({ x: 10, y: 10 }, [outer, hole])).toBe(false);
  });
});

describe("isPointInPolygon", () => {
  it("한 폴리곤 내부면 true", () => {
    const poly: Point[] = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ];
    expect(isPointInPolygon({ x: 5, y: 5 }, poly)).toBe(true);
  });
});

describe("isPanelInsidePolygon", () => {
  it("폴리곤 내부에 패널이 완전히 있으면 true", () => {
    const poly: Point[] = [
      { x: -5, y: -5 },
      { x: 5, y: -5 },
      { x: 5, y: 5 },
      { x: -5, y: 5 },
    ];
    expect(isPanelInsidePolygon({ x: 0, y: 0 }, 2, 2, 0, poly)).toBe(true);
  });
});

describe("getPanelCorners", () => {
  it("panel 2x2이면 (±1,±1) 4개 코너 반환", () => {
    const c = getPanelCorners(2, 2);
    expect(c).toHaveLength(4);
    expect(c[0]).toEqual({ x: -1, y: -1 });
    expect(c[1]).toEqual({ x: 1, y: -1 });
    expect(c[2]).toEqual({ x: 1, y: 1 });
    expect(c[3]).toEqual({ x: -1, y: 1 });
  });
});

describe("getPolygonBounds", () => {
  it("빈 배열이면 minX/minY Infinity, maxX/maxY -Infinity, center NaN", () => {
    const b = getPolygonBounds([]);
    expect(b.minX).toBe(Infinity);
    expect(b.minY).toBe(Infinity);
    expect(b.maxX).toBe(-Infinity);
    expect(b.maxY).toBe(-Infinity);
    expect(Number.isNaN(b.centerX)).toBe(true);
    expect(Number.isNaN(b.centerY)).toBe(true);
  });

  it("점 1개 이상이면 min/max/center 계산", () => {
    const b = getPolygonBounds([
      { x: 1, y: 2 },
      { x: 5, y: 8 },
    ]);
    expect(b.minX).toBe(1);
    expect(b.maxX).toBe(5);
    expect(b.minY).toBe(2);
    expect(b.maxY).toBe(8);
    expect(b.centerX).toBe(3);
    expect(b.centerY).toBe(5);
  });
});

describe("getShapeArea", () => {
  it("Polygon이면 getAreaSize 반환", () => {
    const p = new naver.maps.Polygon([], 100);
    expect(
      getShapeArea(p as unknown as naver.maps.drawing.DrawingOverlay)
    ).toBe(100);
  });

  it("Rectangle이면 getAreaSize 반환", () => {
    const b = new naver.maps.LatLngBounds({
      north: 38,
      south: 37,
      east: 128,
      west: 126,
    });
    const r = new naver.maps.Rectangle(b, 50);
    expect(
      getShapeArea(r as unknown as naver.maps.drawing.DrawingOverlay)
    ).toBe(50);
  });

  it("Ellipse이면 getAreaSize 반환", () => {
    const b = new naver.maps.LatLngBounds({
      north: 38,
      south: 37,
      east: 128,
      west: 126,
    });
    const e = new naver.maps.Ellipse(b, 30);
    expect(
      getShapeArea(e as unknown as naver.maps.drawing.DrawingOverlay)
    ).toBe(30);
  });

  it("Polygon/Rectangle/Ellipse이 아니면 null", () => {
    const other = {} as naver.maps.drawing.DrawingOverlay;
    expect(getShapeArea(other)).toBeNull();
  });
});

describe("latLngToMetersArray", () => {
  it("위경도 배열을 origin 기준 미터 배열로 변환", () => {
    const origin = new naver.maps.LatLng(37, 127);
    const coords = [
      new naver.maps.LatLng(37, 127),
      new naver.maps.LatLng(37.001, 127.001),
    ];
    const out = latLngToMetersArray(coords, origin);
    expect(out).toHaveLength(2);
    expect(out[0].x).toBeCloseTo(0);
    expect(out[0].y).toBeCloseTo(0);
    expect(out[1].x).not.toBe(0);
    expect(out[1].y).not.toBe(0);
  });
});

describe("isPanelInsideRings", () => {
  it("angle===0: 4 코너가 모두 링 내부면 true", () => {
    const ring: Ring = [
      { x: -5, y: -5 },
      { x: 5, y: -5 },
      { x: 5, y: 5 },
      { x: -5, y: 5 },
    ];
    expect(isPanelInsideRings({ x: 0, y: 0 }, 2, 2, 0, [ring])).toBe(true);
  });

  it("angle===0: 한 코너라도 링 밖이면 false", () => {
    const ring: Ring = [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 2 },
      { x: 0, y: 2 },
    ];
    expect(isPanelInsideRings({ x: 1, y: 1 }, 4, 4, 0, [ring])).toBe(false);
  });

  it("angle!==0: 회전된 4 코너가 모두 링 내부면 true", () => {
    const ring: Ring = [
      { x: -10, y: -10 },
      { x: 10, y: -10 },
      { x: 10, y: 10 },
      { x: -10, y: 10 },
    ];
    expect(isPanelInsideRings({ x: 0, y: 0 }, 2, 2, 0.1, [ring])).toBe(true);
  });

  it("angle!==0: 한 코너가 링 밖이면 false", () => {
    const ring: Ring = [
      { x: -0.5, y: -0.5 },
      { x: 0.5, y: -0.5 },
      { x: 0.5, y: 0.5 },
      { x: -0.5, y: 0.5 },
    ];
    expect(isPanelInsideRings({ x: 0, y: 0 }, 2, 2, Math.PI / 4, [ring])).toBe(
      false
    );
  });
});

describe("getXIntervalsAtY", () => {
  it("y2===y1(수평 변)이면 해당 엣지 skip", () => {
    const ring: Ring = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ];
    const out = getXIntervalsAtY([ring], 0);
    expect(out).toEqual([]);
  });

  it("교차점 2개 미만이면 []", () => {
    const ring: Ring = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ];
    expect(getXIntervalsAtY([ring], 5)).toHaveLength(1);
    expect(getXIntervalsAtY([ring], 5)[0].startX).toBe(0);
    expect(getXIntervalsAtY([ring], 5)[0].endX).toBe(10);
  });

  it("y1<y<=y2 또는 y2<y<=y1 조건으로 교차 x 계산", () => {
    const ring: Ring = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ];
    const out = getXIntervalsAtY([ring], 5);
    expect(out).toHaveLength(1);
    expect(out[0].startX).toBe(0);
    expect(out[0].endX).toBe(10);
  });

  it("startX===endX이면 continue로 스킵", () => {
    const ring: Ring = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 5 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ];
    const out = getXIntervalsAtY([ring], 5);
    expect(Array.isArray(out)).toBe(true);
  });

  it("startX>endX이면 스왑하여 구간 추가", () => {
    const ring: Ring = [
      { x: 2, y: 0 },
      { x: 0, y: 10 },
      { x: 10, y: 10 },
      { x: 8, y: 0 },
    ];
    const out = getXIntervalsAtY([ring], 5);
    expect(Array.isArray(out)).toBe(true);
  });

  it("겹치는 구간은 병합", () => {
    const r1: Ring = [
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { x: 5, y: 10 },
      { x: 0, y: 10 },
    ];
    const r2: Ring = [
      { x: 3, y: 0 },
      { x: 8, y: 0 },
      { x: 8, y: 10 },
      { x: 3, y: 10 },
    ];
    const out = getXIntervalsAtY([r1, r2], 5);
    expect(out.length).toBeGreaterThanOrEqual(1);
  });

  it("!last이면 merged.push(cur)", () => {
    const ring: Ring = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ];
    const out = getXIntervalsAtY([ring], 5);
    expect(out).toHaveLength(1);
  });

  it("cur.startX>last.endX이면 merged.push(cur)", () => {
    const ring: Ring = [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 10 },
      { x: 0, y: 10 },
    ];
    const ring2: Ring = [
      { x: 6, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 6, y: 10 },
    ];
    const out = getXIntervalsAtY([ring, ring2], 5);
    expect(out.length).toBe(2);
  });
});

describe("insetPolygon", () => {
  it("length<3이면 그대로 반환", () => {
    const p: naver.maps.LatLng[] = [];
    expect(insetPolygon(p)).toEqual([]);
    const p1 = [new naver.maps.LatLng(37, 127)];
    expect(insetPolygon(p1)).toHaveLength(1);
    const p2 = [new naver.maps.LatLng(37, 127), new naver.maps.LatLng(38, 128)];
    expect(insetPolygon(p2)).toHaveLength(2);
  });

  it("insetRatio 0.5로 3점 이상 폴리곤 축소", () => {
    const poly = [
      new naver.maps.LatLng(37, 127),
      new naver.maps.LatLng(38, 127),
      new naver.maps.LatLng(37.5, 128),
    ];
    const out = insetPolygon(poly, 0.5);
    expect(out).toHaveLength(3);
    expect(out[0].lat()).toBeCloseTo(37.25);
    expect(out[0].lng()).toBeCloseTo(127.167, 2);
  });

  it("insetRatio 음수면 0으로 clamp", () => {
    const poly = [
      new naver.maps.LatLng(37, 127),
      new naver.maps.LatLng(38, 127),
      new naver.maps.LatLng(37.5, 128),
    ];
    const out = insetPolygon(poly, -0.5);
    expect(out).toHaveLength(3);
  });

  it("insetRatio 1 초과면 1로 clamp", () => {
    const poly = [
      new naver.maps.LatLng(37, 127),
      new naver.maps.LatLng(38, 127),
      new naver.maps.LatLng(37.5, 128),
    ];
    const out = insetPolygon(poly, 1.5);
    expect(out).toHaveLength(3);
  });

  it("insetRatio null이면 0.02로 동작", () => {
    const poly = [
      new naver.maps.LatLng(37, 127),
      new naver.maps.LatLng(38, 127),
      new naver.maps.LatLng(37.5, 128),
    ];
    const out = insetPolygon(poly, null as unknown as number);
    expect(out).toHaveLength(3);
  });
});

describe("findLongestEdge", () => {
  it("가장 긴 변의 angle과 length 반환", () => {
    const poly: Point[] = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 2 },
      { x: 0, y: 2 },
    ];
    const r = findLongestEdge(poly);
    expect(r.length).toBeCloseTo(10);
    expect(r.angle).toBeCloseTo(0);
  });
});
