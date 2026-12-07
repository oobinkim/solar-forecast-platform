import { beforeAll, describe, expect, it, vi } from "vitest";

import { createNaverMapsMock } from "../../../../mocks/naver-maps";
import { createNaverMap } from "@src/features";

beforeAll(() => {
  const base = createNaverMapsMock();
  (base.maps as Record<string, unknown>).MapTypeId = {
    NORMAL: "normal",
    SATELLITE: "satellite",
  };
  (base.maps as Record<string, unknown>).Map = class MockMap {
    _node: HTMLDivElement;
    _opts: Record<string, unknown>;
    constructor(node: HTMLDivElement, opts: Record<string, unknown>) {
      this._node = node;
      this._opts = opts;
    }
  };
  (base.maps as Record<string, unknown>).Event = {
    once: (_t: unknown, _e: string, fn: () => void) => fn(),
  };
  vi.stubGlobal("naver", base);
});

describe("createNaverMap", () => {
  it("Map 생성 후 init 시 onMapReady 호출", () => {
    const onMapReady = vi.fn();
    const node = document.createElement("div");
    createNaverMap({
      node,
      center: { lat: 37.5, lng: 127 },
      zoom: 14,
      onMapReady,
    });
    expect(onMapReady).toHaveBeenCalledTimes(1);
    expect(onMapReady.mock.calls[0]![0]).toBeDefined();
  });

  it("initialMapType satellite면 mapTypeId SATELLITE", () => {
    const node = document.createElement("div");
    const map = createNaverMap({
      node,
      center: { lat: 37.5, lng: 127 },
      zoom: 14,
      initialMapType: "satellite",
    }) as { _opts?: { mapTypeId?: string } };
    expect(map._opts?.mapTypeId).toBe("satellite");
  });

  it("initialMapType normal이면 mapTypeId NORMAL", () => {
    const node = document.createElement("div");
    const map = createNaverMap({
      node,
      center: { lat: 37.5, lng: 127 },
      zoom: 14,
      initialMapType: "normal",
    }) as { _opts?: { mapTypeId?: string } };
    expect(map._opts?.mapTypeId).toBe("normal");
  });

  it("disablePan true면 draggable false", () => {
    const node = document.createElement("div");
    const map = createNaverMap({
      node,
      center: { lat: 37.5, lng: 127 },
      zoom: 14,
      disablePan: true,
    }) as { _opts?: { draggable?: boolean } };
    expect(map._opts?.draggable).toBe(false);
  });

  it("disableScrollZoom true면 scrollWheel·pinchZoom false", () => {
    const node = document.createElement("div");
    const map = createNaverMap({
      node,
      center: { lat: 37.5, lng: 127 },
      zoom: 14,
      disableScrollZoom: true,
    }) as { _opts?: { scrollWheel?: boolean; pinchZoom?: boolean } };
    expect(map._opts?.scrollWheel).toBe(false);
    expect(map._opts?.pinchZoom).toBe(false);
  });
});
