import { beforeAll, describe, expect, it, vi } from "vitest";

import { createNaverMapsMock } from "../../../../mocks/naver-maps";
import { setupInfoWindow } from "@src/features";

beforeAll(() => {
  const base = createNaverMapsMock();
  (base.maps as Record<string, unknown>).Event = {
    addListener: (_t: unknown, _ev: string, fn: () => void) => {
      (
        window as unknown as { __infoWindowClick?: () => void }
      ).__infoWindowClick = fn;
      return {};
    },
  };
  vi.stubGlobal("naver", base);
});

describe("setupInfoWindow", () => {
  it("클릭 시 getMap이 truthy면 close, falsy면 open(map, marker)", () => {
    const open = vi.fn();
    const close = vi.fn();
    const getMap = vi.fn();
    (naver.maps as Record<string, unknown>).InfoWindow = class {
      constructor(_opts: unknown) {}
      open = open;
      close = close;
      getMap = getMap;
    };
    const map = {} as naver.maps.Map;
    const marker = {} as naver.maps.Marker;
    setupInfoWindow(marker, map, "content");

    getMap.mockReturnValue(map);
    (window as unknown as { __infoWindowClick?: () => void })
      .__infoWindowClick!();
    expect(close).toHaveBeenCalled();

    getMap.mockReturnValue(null);
    (window as unknown as { __infoWindowClick?: () => void })
      .__infoWindowClick!();
    expect(open).toHaveBeenCalledWith(map, marker);
  });
});
