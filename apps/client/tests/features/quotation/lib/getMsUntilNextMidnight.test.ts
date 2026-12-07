import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getMsUntilNextMidnight } from "@src/features";

describe("getMsUntilNextMidnight", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2025-01-15T12:00:00.000Z") });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("고정 시각에서 다음 자정까지 diff(now, millisecond)가 0보다 크다", () => {
    const ms = getMsUntilNextMidnight();
    expect(ms).toBeGreaterThan(0);
    expect(ms).toBeLessThanOrEqual(24 * 60 * 60 * 1000);
  });
});
