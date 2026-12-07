import { describe, expect, it } from "vitest";

import { createFixedPdfPages } from "@src/features";

const QUOTATION_MIN = {
  location: null,
  polygon: [] as Array<Array<{ lat: number; lng: number }>>,
  panelLayout: null,
  totalPanels: 10,
  mapType: "normal" as const,
};

const LEASE_MIN = {
  calculations: {
    total_kepco_20years: 1e8,
    total_lease_20years: 8e7,
    savings_20years: 2e7,
    savings_rate_lease_percent: 20,
  },
  total_savings: "2천만원",
  lease_rate: "100",
  kepco_rate: "120",
  yearly_breakdown: [
    { year: 1, kepco_cost: 5e6, lease_cost: 4e6 },
    { year: 2, kepco_cost: 5.1e6, lease_cost: 4e6 },
  ],
  chart_data: {
    lease: [{ id: "l1", name: "리스", lease: 4e6, KEPCO: 0 }],
    kepco: [{ id: "k1", name: "한전", lease: 0, KEPCO: 5e6 }],
  },
};

describe("createFixedPdfPages", () => {
  it("고정 2페이지 반환: page-1(header, map-section), page-2(savings-section, comparison-section)", () => {
    const pages = createFixedPdfPages({
      data: QUOTATION_MIN,
      leaseData: LEASE_MIN,
    });
    expect(pages).toHaveLength(2);
    expect(pages[0]).toEqual(expect.objectContaining({ key: "page-1" }));
    expect(pages[0].blocks.map(b => b.id)).toEqual(["header", "map-section"]);
    expect(pages[1]).toEqual(expect.objectContaining({ key: "page-2" }));
    expect(pages[1].blocks.map(b => b.id)).toEqual([
      "savings-section",
      "comparison-section",
    ]);
  });

  it("mapImageUrl 전달 시 map-section 블록에 전달", () => {
    const pages = createFixedPdfPages({
      data: QUOTATION_MIN,
      leaseData: LEASE_MIN,
      mapImageUrl: "data:image/png;base64,ok",
    });
    expect(pages[0].blocks[1].id).toBe("map-section");
    expect(pages[0].blocks[1].content).toBeDefined();
  });
});
