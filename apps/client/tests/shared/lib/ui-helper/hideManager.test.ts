import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createHideManager } from "@src/shared";

describe("hideManager", () => {
  // 2025-01-15 12:00 KST = 03:00 UTC
  const FIXED_NOW = new Date("2025-01-15T03:00:00.000Z");

  beforeEach(() => {
    vi.useFakeTimers({ now: FIXED_NOW });
    document.cookie = "HIDE_X=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
    document.cookie =
      "HIDE_FEAT=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("createHideManager", () => {
    it("featureName을 대문자로 쿠키 이름에 사용한다", () => {
      document.cookie = "HIDE_FEAT=2025-01-16T00:00:00.000Z; path=/";
      const m = createHideManager("feat");
      expect(m.isVisible()).toBe(false);
    });

    describe("isVisible", () => {
      it("쿠키가 없으면 true를 반환한다", () => {
        document.cookie = "";
        const m = createHideManager("x");
        expect(m.isVisible()).toBe(true);
      });

      it("쿠키가 있어도 만료 시각이 지났으면 true를 반환한다", () => {
        document.cookie = "HIDE_X=2025-01-14T15:00:00.000Z; path=/"; // 과거
        const m = createHideManager("x");
        expect(m.isVisible()).toBe(true);
      });

      it("쿠키가 있고 만료 시각이 안 지났으면 false를 반환한다", () => {
        document.cookie = "HIDE_X=2025-01-16T00:00:00.000Z; path=/"; // 미래
        const m = createHideManager("x");
        expect(m.isVisible()).toBe(false);
      });
    });

    describe("isHidden", () => {
      it("isVisible이 true이면 false를 반환한다", () => {
        document.cookie = "";
        const m = createHideManager("x");
        expect(m.isHidden()).toBe(false);
      });

      it("isVisible이 false이면 true를 반환한다", () => {
        document.cookie = "HIDE_X=2025-01-16T00:00:00.000Z; path=/";
        const m = createHideManager("x");
        expect(m.isHidden()).toBe(true);
      });
    });

    describe("hideForDays", () => {
      it("호출 후 쿠키가 설정되고 isVisible이 false가 된다", () => {
        const m = createHideManager("feat");
        m.hideForDays(1);
        expect(document.cookie).toContain("HIDE_FEAT=");
        expect(m.isVisible()).toBe(false);
      });
    });

    describe("hideForHours", () => {
      it("호출 후 쿠키가 설정되고 isVisible이 false가 된다", () => {
        const m = createHideManager("feat");
        m.hideForHours(2);
        expect(document.cookie).toContain("HIDE_FEAT=");
        expect(m.isVisible()).toBe(false);
      });
    });
  });
});
