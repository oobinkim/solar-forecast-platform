import { describe, expect, it } from "vitest";

import { formatCurrency } from "@src/features";

describe("formatCurrency", () => {
  it("0원은 0만원으로 표기한다", () => {
    expect(formatCurrency(0)).toBe("0만원");
  });

  it("1만원(10_000)은 1만원으로 표기한다", () => {
    expect(formatCurrency(10_000)).toBe("1만원");
  });

  it("천만원(10_000_000)은 1천만원으로 표기한다", () => {
    expect(formatCurrency(10_000_000)).toBe("1천만원");
  });

  it("1억원(100_000_000)은 1억만원으로 표기한다", () => {
    expect(formatCurrency(100_000_000)).toBe("1억만원");
  });

  it("3억 2천만원(320_000_000)은 3억 2천만원으로 표기한다", () => {
    expect(formatCurrency(320_000_000)).toBe("3억 2천만원");
  });

  it("1억 2340만원(123_400_000)은 1억 2천 3백만원으로 표기한다", () => {
    expect(formatCurrency(123_400_000)).toBe("1억 2천 3백만원");
  });

  it("1억 이상에서 백만만 있고 천만이 0이면 1억 N백만원이다", () => {
    expect(formatCurrency(101_000_000)).toBe("1억 1백만원");
  });

  it("1억 미만이고 정확히 천만원 단위(>=1000, %1000===0)면 N천만원이다", () => {
    expect(formatCurrency(10_000_000)).toBe("1천만원");
    expect(formatCurrency(20_000_000)).toBe("2천만원");
  });

  it("1000만 미만이면 N만원이다", () => {
    expect(formatCurrency(5_000_000)).toBe("500만원");
  });

  it("1천만 이상이지만 천만원 단위가 아니면 N만원이다", () => {
    expect(formatCurrency(12_340_000)).toBe("1234만원");
  });

  it("부동소수는 Math.round 후 만원 단위로 적용한다", () => {
    expect(formatCurrency(1234.56)).toBe("0만원");
    expect(formatCurrency(25_000.4)).toBe("2만원");
    expect(formatCurrency(29_999.5)).toBe("3만원");
  });
});
