import { describe, it, expect, beforeAll } from "vitest";
import { calculatePanelLayout } from "@src/features/map/lib/panel/calculatePanelLayout";

// naver.maps 글로벌 목업 (jsdom 환경에서 필요)
beforeAll(() => {
  const LatLngClass = class {
    private _lat: number;
    private _lng: number;
    constructor(lat: number, lng: number) {
      this._lat = lat;
      this._lng = lng;
    }
    lat() { return this._lat; }
    lng() { return this._lng; }
  };
  (global as unknown as { naver: unknown }).naver = {
    maps: { LatLng: LatLngClass },
  };
});

// naver.maps.LatLng 인스턴스를 생성하는 헬퍼
function makeLatLng(lat: number, lng: number): naver.maps.LatLng {
  return new (global as unknown as { naver: { maps: { LatLng: new (lat: number, lng: number) => naver.maps.LatLng } } }).naver.maps.LatLng(lat, lng);
}

// 테스트용 직사각형 폴리곤 (위도 37.5°, 경도 127.0° 기준 약 100m×50m)
// - {lat: 37.5000, lng: 127.0000}
// - {lat: 37.5000, lng: 127.0010} (동쪽으로 약 90m)
// - {lat: 37.5005, lng: 127.0010} (북쪽으로 약 55m)
// - {lat: 37.5005, lng: 127.0000}
function makeTestPolygon(): naver.maps.LatLng[][] {
  const outerRing: naver.maps.LatLng[] = [
    makeLatLng(37.5000, 127.0000),
    makeLatLng(37.5000, 127.0010),
    makeLatLng(37.5005, 127.0010),
    makeLatLng(37.5005, 127.0000),
  ];
  return [outerRing];
}

// 패널 기본 설정 (소형 패널 사용해서 배치가 잘 되게)
const BASE_CONFIG = {
  widthMm: 1000,   // 1m
  heightMm: 2000,  // 2m
  gapMm: 100,      // 0.1m
  rowGapMm: 500,   // 0.5m
};

describe("calculatePanelLayout 실제 함수 호출 통합 테스트", () => {
  it("빈 polygons 배열을 넘기면 빈 결과를 반환한다", () => {
    const result = calculatePanelLayout([], BASE_CONFIG);
    expect(result.panels).toHaveLength(0);
    expect(result.totalPanels).toBe(0);
    expect(result.rows).toBe(0);
    expect(result.columns).toBe(0);
  });

  it("layoutAngleDeg = undefined (자동 모드): 폴리곤을 주면 패널이 배치되고 panels 배열이 비어 있지 않다", () => {
    const polygon = makeTestPolygon();
    const result = calculatePanelLayout([polygon], {
      ...BASE_CONFIG,
      layoutAngleDeg: undefined,
    });

    // 패널이 하나 이상 배치되어야 함
    expect(result.totalPanels).toBeGreaterThan(0);
    expect(result.panels.length).toBe(result.totalPanels);

    // 각 패널에는 center(lat/lng 메서드 포함)와 corners(4개)가 있어야 함
    const firstPanel = result.panels[0];
    expect(typeof firstPanel.center.lat).toBe("function");
    expect(typeof firstPanel.center.lng).toBe("function");
    expect(firstPanel.corners).toHaveLength(4);
  });

  it("layoutAngleDeg = 0 (수동 0도): 패널이 배치되고 각 패널의 angle이 0에 가깝다", () => {
    const polygon = makeTestPolygon();
    const result = calculatePanelLayout([polygon], {
      ...BASE_CONFIG,
      layoutAngleDeg: 0,
    });

    expect(result.totalPanels).toBeGreaterThan(0);

    // layoutAngleDeg = 0이면 edgeAngle = 0 * π / 180 = 0
    // 각 패널의 angle 필드가 0이어야 함
    for (const panel of result.panels) {
      expect(panel.angle).toBeCloseTo(0, 10);
    }
  });

  it("layoutAngleDeg = 90 (수동 90도): 패널이 배치되고 각 패널의 angle이 π/2에 가깝다", () => {
    const polygon = makeTestPolygon();
    const result = calculatePanelLayout([polygon], {
      ...BASE_CONFIG,
      layoutAngleDeg: 90,
    });

    expect(result.totalPanels).toBeGreaterThan(0);

    // layoutAngleDeg = 90이면 edgeAngle = 90 * π / 180 = π/2
    for (const panel of result.panels) {
      expect(panel.angle).toBeCloseTo(Math.PI / 2, 10);
    }
  });

  it("반환값 구조가 올바르다 (panels, totalPanels, rows, columns, rowDetails)", () => {
    const polygon = makeTestPolygon();
    const result = calculatePanelLayout([polygon], {
      ...BASE_CONFIG,
      layoutAngleDeg: 0,
    });

    expect(result).toHaveProperty("panels");
    expect(result).toHaveProperty("totalPanels");
    expect(result).toHaveProperty("rows");
    expect(result).toHaveProperty("columns");
    expect(result).toHaveProperty("rowDetails");
    expect(Array.isArray(result.panels)).toBe(true);
    expect(Array.isArray(result.rowDetails)).toBe(true);
    expect(typeof result.totalPanels).toBe("number");
    expect(typeof result.rows).toBe("number");
    expect(typeof result.columns).toBe("number");
  });
});

describe("고급 설정 파라미터 동작", () => {
  let polygon: naver.maps.LatLng[][];

  beforeAll(() => {
    polygon = makeTestPolygon();
  });

  it("boundarySetbackM=0 이면 SAFETY_MARGIN=0.15 기본값보다 패널 수가 같거나 많다", () => {
    const baseline = calculatePanelLayout([polygon], BASE_CONFIG);
    const noSetback = calculatePanelLayout([polygon], {
      ...BASE_CONFIG,
      boundarySetbackM: 0,
    });
    expect(noSetback.totalPanels).toBeGreaterThanOrEqual(baseline.totalPanels);
  });

  it("modulePaddingMm=200 이면 피치가 늘어나 기본값보다 패널 수가 같거나 적다", () => {
    const baseline = calculatePanelLayout([polygon], BASE_CONFIG);
    const withPadding = calculatePanelLayout([polygon], {
      ...BASE_CONFIG,
      modulePaddingMm: 200,
    });
    expect(withPadding.totalPanels).toBeLessThanOrEqual(baseline.totalPanels);
  });

  it("maintenanceRowInterval=3 이면 기본값보다 패널 수가 적다", () => {
    const baseline = calculatePanelLayout([polygon], BASE_CONFIG);
    const withMaintenance = calculatePanelLayout([polygon], {
      ...BASE_CONFIG,
      maintenanceRowInterval: 3,
    });
    expect(withMaintenance.totalPanels).toBeLessThan(baseline.totalPanels);
  });

  it("maintenanceRowInterval=0 이면 기본값과 패널 수가 동일하다", () => {
    const baseline = calculatePanelLayout([polygon], BASE_CONFIG);
    const noMaintenance = calculatePanelLayout([polygon], {
      ...BASE_CONFIG,
      maintenanceRowInterval: 0,
    });
    expect(noMaintenance.totalPanels).toBe(baseline.totalPanels);
  });
});
