import { describe, expect, it, vi } from "vitest";

import { buildPanelLayoutResult } from "@src/features/proposal/lib/captureProposalLayoutImage";
import type { QuotationData } from "@src/features/quotation";

vi.stubGlobal("naver", {
  maps: {
    LatLng: class LatLngMock {
      constructor(
        private readonly latitude: number,
        private readonly longitude: number
      ) {}

      lat() {
        return this.latitude;
      }

      lng() {
        return this.longitude;
      }
    },
  },
});

const baseQuotationData: QuotationData = {
  location: null,
  polygon: [],
  panelLayout: null,
  totalPanels: 1,
  mapType: "normal",
};

describe("buildPanelLayoutResult", () => {
  it("저장된 compact panelLayout 포맷을 지도 렌더링 포맷으로 변환한다", () => {
    const result = buildPanelLayoutResult({
      ...baseQuotationData,
      panelLayout: {
        panels: [
          [
            37.1, 127.1, 37.0, 127.0, 37.0, 127.2, 37.2, 127.2, 37.2, 127.0, 3,
            4, 15, 1,
          ],
        ],
        totalPanels: 1,
        rows: 1,
        columns: 1,
        orientation: 15,
        rowDetails: [{ rowId: 3, panelCount: 1 }],
      },
    });

    expect(result).not.toBeNull();
    expect(result?.panels).toHaveLength(1);
    expect(result?.panels[0]?.center.lat()).toBe(37.1);
    expect(result?.panels[0]?.center.lng()).toBe(127.1);
    expect(result?.panels[0]?.corners).toHaveLength(4);
    expect(result?.panels[0]?.rowId).toBe(3);
    expect(result?.panels[0]?.colId).toBe(4);
    expect(result?.panels[0]?.angle).toBe(15);
    expect(result?.panels[0]?.polygonIndex).toBe(1);
  });

  it("유효하지 않은 compact panel 데이터는 건너뛴다", () => {
    const result = buildPanelLayoutResult({
      ...baseQuotationData,
      panelLayout: {
        panels: [[37.1, 127.1, 37.0]],
        totalPanels: 1,
        rows: 1,
        columns: 1,
        orientation: 0,
        rowDetails: [],
      },
    });

    expect(result).not.toBeNull();
    expect(result?.panels).toHaveLength(0);
  });
});
