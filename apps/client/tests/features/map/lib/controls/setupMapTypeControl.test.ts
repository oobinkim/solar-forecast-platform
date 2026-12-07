import { beforeAll, describe, expect, it, vi } from "vitest";

import { createNaverMapsMock } from "../../../../mocks/naver-maps";
import { setupMapTypeControl } from "@src/features";

beforeAll(() => {
  const base = createNaverMapsMock();
  (base.maps as Record<string, unknown>).MapTypeId = {
    NORMAL: "normal",
    SATELLITE: "satellite",
  };
  vi.stubGlobal("naver", base);
});

describe("setupMapTypeControl", () => {
  it("changeMapType: 현재 타입과 다르면 setMapTypeId 및 onMapTypeChanged 호출", () => {
    const setMapTypeId = vi.fn();
    const onMapTypeChanged = vi.fn();
    const map = {
      getMapTypeId: () => "normal",
      setMapTypeId,
    } as unknown as naver.maps.Map;
    const ctrl = setupMapTypeControl(map, { onMapTypeChanged });
    ctrl.changeMapType("satellite" as naver.maps.MapTypeId);
    expect(setMapTypeId).toHaveBeenCalledWith("satellite");
    expect(onMapTypeChanged).toHaveBeenCalledWith("satellite");
  });

  it("changeMapType: 현재 타입과 같으면 setMapTypeId·onMapTypeChanged 미호출", () => {
    const setMapTypeId = vi.fn();
    const onMapTypeChanged = vi.fn();
    const map = {
      getMapTypeId: () => "satellite",
      setMapTypeId,
    } as unknown as naver.maps.Map;
    const ctrl = setupMapTypeControl(map, { onMapTypeChanged });
    ctrl.changeMapType("satellite" as naver.maps.MapTypeId);
    expect(setMapTypeId).not.toHaveBeenCalled();
    expect(onMapTypeChanged).not.toHaveBeenCalled();
  });

  it("getCurrentMapType은 map.getMapTypeId 반환", () => {
    const map = { getMapTypeId: () => "normal" } as unknown as naver.maps.Map;
    const ctrl = setupMapTypeControl(map);
    expect(ctrl.getCurrentMapType()).toBe("normal");
  });
});
