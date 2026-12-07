import { describe, expect, it } from "vitest";

import { calculateLOD } from "@src/features";

describe("calculateLOD", () => {
  it("zoom 20 이상이면 HIGH(3)를 반환한다", () => {
    expect(calculateLOD(20)).toBe(3);
    expect(calculateLOD(21)).toBe(3);
  });

  it("zoom 19 이상 20 미만이면 MEDIUM(2)를 반환한다", () => {
    expect(calculateLOD(19)).toBe(2);
  });

  it("zoom 18 이하면 LOW(1)를 반환한다", () => {
    expect(calculateLOD(18)).toBe(1);
    expect(calculateLOD(18.9)).toBe(1);
    expect(calculateLOD(17)).toBe(1);
  });
});
