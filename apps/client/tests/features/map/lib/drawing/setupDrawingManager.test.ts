import { beforeAll, describe, expect, it, vi } from "vitest";

import { createNaverMapsMock } from "../../../../mocks/naver-maps";
import { setupDrawingManager } from "@src/features";

beforeAll(() => {
  const base = createNaverMapsMock();
  const setMap = vi.fn();
  (base.maps as Record<string, unknown>).drawing = {
    ...(base.maps as Record<string, unknown>).drawing,
    DrawingManager: class MockDrawingManager {
      setMap = setMap;
      getOverlays = () => [];
      getDrawings = () => [];
      constructor(_opts: unknown) {}
    },
    DrawingMode: { POLYLINE: 1, RECTANGLE: 2, ELLIPSE: 3 },
  };
  (base.maps as Record<string, unknown>).Event = {
    addListener: vi.fn(() => ({})),
  };
  vi.stubGlobal("naver", base);
});

describe("setupDrawingManager", () => {
  it("map과 config로 호출 시 manager, undo, redo, clear, getShapes, calculatePanels, clearPanels 반환", () => {
    const map = {
      getElement: () => document.createElement("div"),
    } as unknown as naver.maps.Map;
    const ctrl = setupDrawingManager(map, { enableUndoRedo: false });
    expect(ctrl.manager).toBeDefined();
    expect(typeof ctrl.undo).toBe("function");
    expect(typeof ctrl.redo).toBe("function");
    expect(typeof ctrl.clear).toBe("function");
    expect(ctrl.getShapes()).toEqual([]);
    expect(typeof ctrl.calculatePanels).toBe("function");
    expect(typeof ctrl.clearPanels).toBe("function");
  });

  it("clear 호출 시 예외 없이 실행", () => {
    const map = {
      getElement: () => document.createElement("div"),
    } as unknown as naver.maps.Map;
    const ctrl = setupDrawingManager(map, { enableUndoRedo: false });
    expect(() => ctrl.clear()).not.toThrow();
  });

  it("clearPanels 호출 시 예외 없이 실행", () => {
    const map = {
      getElement: () => document.createElement("div"),
    } as unknown as naver.maps.Map;
    const ctrl = setupDrawingManager(map, {});
    expect(() => ctrl.clearPanels()).not.toThrow();
  });
});
