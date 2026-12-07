import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchCoordinates, type AddressResult } from "@src/features";

const mockGet = vi.hoisted(() => vi.fn());
vi.mock("@src/features/estimate/lib/getCoordinatesForAddress", () => ({
  getCoordinatesForAddress: (addr: string) => mockGet(addr),
}));

const item: AddressResult = {
  zip_code: "14345",
  road_address: "경기 광명시 양지로 21",
  jibun_address: "경기 광명시 일직동 123-1",
  address1: "경기도 광명시 양지로 21 (일직동)",
};

describe("fetchCoordinates", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("road_address로 좌표를 찾으면 해당 좌표를 반환한다", async () => {
    mockGet.mockResolvedValueOnce({ lat: 37.4, lng: 126.8 });
    const r = await fetchCoordinates(item);
    expect(r).toEqual({ lat: 37.4, lng: 126.8 });
    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledWith("경기 광명시 양지로 21");
  });

  it("road_address가 실패하면 road_address + address1으로 재시도한다", async () => {
    mockGet
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ lat: 37.5, lng: 127 });
    const r = await fetchCoordinates(item);
    expect(r).toEqual({ lat: 37.5, lng: 127 });
    expect(mockGet).toHaveBeenNthCalledWith(1, "경기 광명시 양지로 21");
    expect(mockGet).toHaveBeenNthCalledWith(
      2,
      "경기 광명시 양지로 21 경기도 광명시 양지로 21 (일직동)"
    );
  });

  it("road_address와 full 주소가 실패하면 jibun_address로 시도한다", async () => {
    mockGet
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ lat: 37.3, lng: 126.9 });
    const r = await fetchCoordinates(item);
    expect(r).toEqual({ lat: 37.3, lng: 126.9 });
    expect(mockGet).toHaveBeenNthCalledWith(3, "경기 광명시 일직동 123-1");
  });

  it("모두 실패하면 null을 반환한다", async () => {
    mockGet.mockResolvedValue(null);
    const r = await fetchCoordinates(item);
    expect(r).toBeNull();
    expect(mockGet).toHaveBeenCalledTimes(3);
  });

  it("jibun_address가 빈 문자열이면 jibun 시도를 하지 않는다", async () => {
    mockGet.mockResolvedValue(null);
    const noJibun: AddressResult = { ...item, jibun_address: "" };
    const r = await fetchCoordinates(noJibun);
    expect(r).toBeNull();
    expect(mockGet).toHaveBeenCalledTimes(2);
  });
});
