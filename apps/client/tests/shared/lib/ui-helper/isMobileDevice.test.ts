import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

describe("isMobileDevice", () => {
  let origNavigator: typeof globalThis.navigator;

  beforeAll(() => {
    origNavigator = globalThis.navigator;
  });

  afterEach(() => {
    vi.stubGlobal("navigator", origNavigator);
    vi.resetModules();
  });

  it("navigator가 undefined이면 isMobile은 false이다", async () => {
    vi.stubGlobal("navigator", undefined);
    vi.resetModules();
    const { isMobile } = await import("@src/shared");
    expect(isMobile).toBe(false);
  });

  it("navigator.userAgent가 정규에 매치되면 isMobile은 true이다", async () => {
    vi.stubGlobal("navigator", {
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15",
    });
    vi.resetModules();
    const { isMobile } = await import("@src/shared");
    expect(isMobile).toBe(true);
  });

  it("navigator.userAgent가 정규에 매치되지 않으면 isMobile은 false이다", async () => {
    vi.stubGlobal("navigator", {
      userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    });
    vi.resetModules();
    const { isMobile } = await import("@src/shared");
    expect(isMobile).toBe(false);
  });
});
