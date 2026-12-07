import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  clearQuotationData,
  loadQuotationData,
  saveQuotationData,
} from "@src/features";

const VALID_DATA = {
  totalPanels: 10,
  polygon: [] as Array<Array<{ lat: number; lng: number }>>,
  location: null as {
    id: string;
    name: string;
    address: string;
    zipCode: string;
    lat: number;
    lng: number;
    detailedAddress: string;
  } | null,
  panelLayout: null as object | null,
  mapType: "normal" as const,
};

describe("quotationStorage", () => {
  const STORAGE_KEY = "quotationData";

  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("validateQuotationData (via loadQuotationData)", () => {
    it("raw가 null이면 null을 반환한다", () => {
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
      expect(loadQuotationData()).toBeNull();
    });

    it("data가 null이면 null을 반환한다", () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ version: 1, data: null })
      );
      expect(loadQuotationData()).toBeNull();
    });

    it("data가 {}이면 null을 반환한다", () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ version: 1, data: {} })
      );
      expect(loadQuotationData()).toBeNull();
    });

    it("totalPanels가 숫자가 아니면 null을 반환한다", () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: 1,
          data: { ...VALID_DATA, totalPanels: "10" },
        })
      );
      expect(loadQuotationData()).toBeNull();
    });

    it("location이 null도 객체도 아니면 null을 반환한다", () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: 1,
          data: { ...VALID_DATA, location: "invalid" },
        })
      );
      expect(loadQuotationData()).toBeNull();
    });

    it("panelLayout이 null도 객체도 아니면 null을 반환한다", () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: 1,
          data: { ...VALID_DATA, panelLayout: "invalid" },
        })
      );
      expect(loadQuotationData()).toBeNull();
    });

    it("polygon이 배열이 아니면 null을 반환한다", () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: 1,
          data: { ...VALID_DATA, polygon: "not-array" },
        })
      );
      expect(loadQuotationData()).toBeNull();
    });

    it("유효한 data면 파싱된 데이터를 반환한다", () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ version: 1, data: VALID_DATA })
      );
      expect(loadQuotationData()).toEqual(VALID_DATA);
    });
  });

  describe("loadQuotationData", () => {
    it("버전이 불일치하면 null을 반환하고 clear한다", () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ version: 99, data: VALID_DATA })
      );
      expect(loadQuotationData()).toBeNull();
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    });

    it("JSON 파싱이 실패하면 null을 반환한다", () => {
      localStorage.setItem(STORAGE_KEY, "invalid json {");
      expect(loadQuotationData()).toBeNull();
    });
  });

  describe("saveQuotationData", () => {
    it("정상 저장 시 localStorage에 기록된다", () => {
      saveQuotationData(VALID_DATA);
      const raw = localStorage.getItem(STORAGE_KEY);
      expect(raw).not.toBeNull();
      const parsed = JSON.parse(raw!);
      expect(parsed.version).toBe(1);
      expect(parsed.data).toEqual(VALID_DATA);
      expect(typeof parsed.timestamp).toBe("number");
    });

    it("setItem이 throw하면 에러를 다시 던진다", () => {
      vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new Error("storage full");
      });
      expect(() => saveQuotationData(VALID_DATA)).toThrow("storage full");
    });
  });

  describe("clearQuotationData", () => {
    it("정상 호출 시 해당 키를 제거한다", () => {
      localStorage.setItem(STORAGE_KEY, "x");
      clearQuotationData();
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    });

    it("removeItem이 throw해도 에러를 다시 던지지 않는다", () => {
      vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
        throw new Error("remove failed");
      });
      expect(() => clearQuotationData()).not.toThrow();
    });
  });
});
