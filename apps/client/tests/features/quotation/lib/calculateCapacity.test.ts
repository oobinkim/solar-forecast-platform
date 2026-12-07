import { describe, expect, it } from "vitest";

import { calculateTotalCapacity, PANEL_CAPACITY_WATT } from "@src/features";

describe("calculateTotalCapacity", () => {
  it("패널 0개는 0.00kW를 반환한다", () => {
    expect(calculateTotalCapacity(0)).toBe("0.00kW");
  });

  it("패널 1개는 PANEL_CAPACITY_WATT/1000을 소수 2자리 kW로 반환한다", () => {
    const expected = ((1 * PANEL_CAPACITY_WATT) / 1000).toFixed(2) + "kW";
    expect(calculateTotalCapacity(1)).toBe(expected);
  });

  it("패널 10개는 10*PANEL_CAPACITY_WATT/1000을 소수 2자리 kW로 반환한다", () => {
    const expected = ((10 * PANEL_CAPACITY_WATT) / 1000).toFixed(2) + "kW";
    expect(calculateTotalCapacity(10)).toBe(expected);
  });

  it("패널 100개는 100*PANEL_CAPACITY_WATT/1000을 소수 2자리 kW로 반환한다", () => {
    const expected = ((100 * PANEL_CAPACITY_WATT) / 1000).toFixed(2) + "kW";
    expect(calculateTotalCapacity(100)).toBe(expected);
  });
});
