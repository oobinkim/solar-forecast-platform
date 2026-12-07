import { beforeAll, describe, expect, it, vi } from "vitest";

import { createNaverMapsMock } from "../../../../mocks/naver-maps";
import {
  createAreaOverlay,
  createMarkerAtPosition,
  createMarkerFromAddress,
  handleMarkerConfig,
} from "@src/features";

beforeAll(() => {
  const base = createNaverMapsMock();
  const setMap = vi.fn();
  (base.maps as Record<string, unknown>).Marker = class MockMarker {
    _opts: unknown;
    setMap = setMap;
    constructor(opts: unknown) {
      this._opts = opts;
    }
  };
  (base.maps as Record<string, unknown>).Point = class MockPoint {
    constructor(
      public x: number,
      public y: number
    ) {}
  };
  (base.maps as Record<string, unknown>).Service = {
    geocode: vi.fn(),
    Status: { OK: 0 },
  };
  vi.stubGlobal("naver", base);
});

describe("createAreaOverlay", () => {
  it("position, area로 마커 생성, map 있으면 setMap(map) 호출", () => {
    const pos = new naver.maps.LatLng(37.5, 127);
    const map = {} as naver.maps.Map;
    const m = createAreaOverlay(pos, 100, map);
    expect(m).toBeDefined();
    expect(
      (m as { setMap: ReturnType<typeof vi.fn> }).setMap
    ).toHaveBeenCalledWith(map);
  });

  it("map 없으면 setMap 미호출", () => {
    const pos = new naver.maps.LatLng(37.5, 127);
    const setMap = vi.fn();
    (naver.maps as Record<string, unknown>).Marker = class {
      setMap = setMap;
      constructor(_opts: unknown) {}
    };
    createAreaOverlay(pos, 50);
    expect(setMap).not.toHaveBeenCalled();
  });
});

describe("createMarkerAtPosition", () => {
  it("map, position으로 마커 반환", () => {
    const map = {} as naver.maps.Map;
    const m = createMarkerAtPosition(map, { lat: 37.5, lng: 127 });
    expect(m).toBeDefined();
  });
});

describe("createMarkerFromAddress", () => {
  it("Service.geocode가 Status.OK가 아니면 reject", async () => {
    const geocode = naver.maps.Service.geocode as ReturnType<typeof vi.fn>;
    geocode.mockImplementation((_opts: unknown, cb: (s: number) => void) => {
      cb(1);
    });
    await expect(
      createMarkerFromAddress({} as naver.maps.Map, "addr")
    ).rejects.toThrow("Geocode failed");
  });

  it("totalCount 0이면 reject", async () => {
    const geocode = naver.maps.Service.geocode as ReturnType<typeof vi.fn>;
    geocode.mockImplementation(
      (
        _opts: unknown,
        cb: (
          s: number,
          r: { v2: { meta: { totalCount: number }; addresses: unknown[] } }
        ) => void
      ) => {
        cb(naver.maps.Service.Status.OK, {
          v2: { meta: { totalCount: 0 }, addresses: [] },
        });
      }
    );
    await expect(
      createMarkerFromAddress({} as naver.maps.Map, "x")
    ).rejects.toThrow("No results found");
  });

  it("OK이고 totalCount>0이면 resolve(marker)", async () => {
    const geocode = naver.maps.Service.geocode as ReturnType<typeof vi.fn>;
    geocode.mockImplementation(
      (
        _opts: unknown,
        cb: (
          s: number,
          r: {
            v2: {
              meta: { totalCount: number };
              addresses: { x: string; y: string }[];
            };
          }
        ) => void
      ) => {
        cb(naver.maps.Service.Status.OK, {
          v2: { meta: { totalCount: 1 }, addresses: [{ x: "127", y: "37.5" }] },
        });
      }
    );
    const map = { setCenter: vi.fn() } as unknown as naver.maps.Map;
    const m = await createMarkerFromAddress(map, "addr");
    expect(m).toBeDefined();
  });
});

describe("handleMarkerConfig", () => {
  it("position 있으면 createMarkerAtPosition 반환", async () => {
    const map = {} as naver.maps.Map;
    const result = await handleMarkerConfig(map, {
      position: { lat: 37.5, lng: 127 },
    });
    expect(result).toBeDefined();
  });

  it("address만 있고 geocode 실패 시 undefined", async () => {
    const geocode = naver.maps.Service.geocode as ReturnType<typeof vi.fn>;
    geocode.mockImplementation((_opts: unknown, cb: (s: number) => void) =>
      cb(1)
    );
    const map = {} as naver.maps.Map;
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await handleMarkerConfig(map, { address: "x" });
    expect(result).toBeUndefined();
    consoleSpy.mockRestore();
  });
});
