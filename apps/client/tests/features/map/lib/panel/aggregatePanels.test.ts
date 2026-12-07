import { beforeAll, describe, expect, it, vi } from "vitest";

import { createNaverMapsMock } from "../../../../mocks/naver-maps";
import { aggregatePanels } from "@src/features";

beforeAll(() => {
  vi.stubGlobal("naver", createNaverMapsMock());
});

function makePanel(
  centerLat: number,
  centerLng: number,
  rowId: number,
  colId: number,
  polygonIndex?: number
) {
  const c = new naver.maps.LatLng(centerLat, centerLng);
  const d = 0.001;
  const corners = [
    new naver.maps.LatLng(centerLat - d, centerLng - d),
    new naver.maps.LatLng(centerLat - d, centerLng + d),
    new naver.maps.LatLng(centerLat + d, centerLng + d),
    new naver.maps.LatLng(centerLat + d, centerLng - d),
  ];
  return {
    center: c,
    corners,
    rowId,
    colId,
    angle: 0,
    polygonIndex,
  };
}

function makePanelWith3Corners(
  centerLat: number,
  centerLng: number,
  rowId: number,
  colId: number
) {
  const c = new naver.maps.LatLng(centerLat, centerLng);
  const d = 0.001;
  const corners = [
    new naver.maps.LatLng(centerLat - d, centerLng - d),
    new naver.maps.LatLng(centerLat + d, centerLng),
    new naver.maps.LatLng(centerLat - d, centerLng + d),
  ];
  return {
    center: c,
    corners,
    rowId,
    colId: 0,
    angle: 0,
  };
}

describe("aggregatePanels", () => {
  it("LOD HIGH(3)이면 individualPanels로 panels 그대로 반환", () => {
    const panels = [makePanel(37.5, 127, 0, 0), makePanel(37.5, 127.001, 0, 1)];
    const layout = {
      panels,
      totalPanels: 2,
      rows: 1,
      columns: 2,
      orientation: 0,
      rowDetails: [{ rowId: 0, panelCount: 2 }],
    };
    const out = aggregatePanels(layout, 3);
    expect(out.level).toBe(3);
    expect(out.individualPanels).toHaveLength(2);
    expect(out.individualPanels).toEqual(panels);
  });

  it("LOD MEDIUM(2)이면 rowPanels로 집계, splitRowByGap 적용", () => {
    const p1 = makePanel(37.5, 127, 0, 0);
    const p2 = makePanel(37.5, 127.00001, 0, 1);
    const layout = {
      panels: [p1, p2],
      totalPanels: 2,
      rows: 1,
      columns: 2,
      orientation: 0,
      rowDetails: [{ rowId: 0, panelCount: 2 }],
    };
    const out = aggregatePanels(layout, 2);
    expect(out.level).toBe(2);
    expect(out.rowPanels).toBeDefined();
    expect(Array.isArray(out.rowPanels)).toBe(true);
  });

  it("LOD MEDIUM에서 gap이 threshold 초과면 segment 분리", () => {
    const gapThresholdDeg = 5 / 111000;
    const p1 = makePanel(37.5, 127, 0, 0);
    const p2 = makePanel(37.5, 127 + gapThresholdDeg + 0.0001, 0, 1);
    const layout = {
      panels: [p1, p2],
      totalPanels: 2,
      rows: 1,
      columns: 2,
      orientation: 0,
      rowDetails: [{ rowId: 0, panelCount: 2 }],
    };
    const out = aggregatePanels(layout, 2);
    expect(out.rowPanels!.length).toBe(2);
  });

  it("LOD LOW(1)이고 originalPolygons가 있으면 outer ring으로 fullPanels", () => {
    const outer = [
      new naver.maps.LatLng(37, 126),
      new naver.maps.LatLng(38, 126),
      new naver.maps.LatLng(38, 128),
      new naver.maps.LatLng(37, 128),
    ];
    const p1 = makePanel(37.5, 127, 0, 0, 0);
    const layout = {
      panels: [p1],
      totalPanels: 1,
      rows: 1,
      columns: 1,
      orientation: 0,
      rowDetails: [{ rowId: 0, panelCount: 1 }],
      originalPolygons: [[outer]],
    };
    const out = aggregatePanels(layout, 1);
    expect(out.level).toBe(1);
    expect(out.fullPanels).toHaveLength(1);
    expect(out.fullPanels![0].panelCount).toBe(1);
    expect(out.fullPanels![0].bounds).toHaveLength(4);
  });

  it("LOD LOW이고 originalPolygons가 없으면 polygonIndex별 createAggregatedPanel fallback", () => {
    const p1 = makePanelWith3Corners(37.5, 127, 0, 0);
    (p1 as { polygonIndex?: number }).polygonIndex = 0;
    const layout = {
      panels: [p1],
      totalPanels: 1,
      rows: 1,
      columns: 1,
      orientation: 0,
      rowDetails: [{ rowId: 0, panelCount: 1 }],
    };
    const out = aggregatePanels(layout, 1);
    expect(out.level).toBe(1);
    expect(out.fullPanels).toHaveLength(1);
    expect(out.fullPanels![0].panelCount).toBe(1);
    expect(out.fullPanels![0].bounds.length).toBeLessThanOrEqual(4);
  });

  it("buildBounds: corners 3개 이하면 points 그대로(bounds.length<=3)", () => {
    const p = makePanelWith3Corners(37.5, 127, 0, 0);
    (p as { polygonIndex?: number }).polygonIndex = 0;
    const layout = {
      panels: [p],
      totalPanels: 1,
      rows: 1,
      columns: 1,
      orientation: 0,
      rowDetails: [{ rowId: 0, panelCount: 1 }],
    };
    const out = aggregatePanels(layout, 1);
    expect(out.fullPanels![0].bounds).toHaveLength(3);
  });

  it("buildBounds: 4개 이상이면 convex hull", () => {
    const p = makePanel(37.5, 127, 0, 0);
    (p as { polygonIndex?: number }).polygonIndex = 0;
    const layout = {
      panels: [p],
      totalPanels: 1,
      rows: 1,
      columns: 1,
      orientation: 0,
      rowDetails: [{ rowId: 0, panelCount: 1 }],
    };
    const out = aggregatePanels(layout, 1);
    expect(out.fullPanels![0].bounds.length).toBeGreaterThanOrEqual(3);
  });
});
