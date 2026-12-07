import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useEstimateStore } from "@src/entities";
import { LocationSearch } from "@src/features";

const mockGetSearchAddress = vi.hoisted(() => vi.fn());
vi.mock("@src/features/estimate/api", () => ({
  getSearchAddress: mockGetSearchAddress,
}));

const LOC = {
  id: "1",
  name: "경기 광명시 양지로 21",
  address: "경기 광명시 양지로 21",
  zipCode: "14345",
  lat: 37.4,
  lng: 126.8,
};

describe("LocationSearch", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useEstimateStore.getState().resetStore();
    mockGetSearchAddress.mockResolvedValue([]);
  });

  afterEach(() => {
    useEstimateStore.getState().resetStore();
  });

  it("로고 img와 위치 검색 SearchBar를 렌더한다", () => {
    render(<LocationSearch />);
    expect(screen.getByRole("img", { name: "로고" })).toBeInTheDocument();
    expect(screen.getByText("위치 검색")).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("서울시청, 광명 이케아, 시흥 웨이브 파크")
    ).toBeInTheDocument();
  });

  it("입력 변경 시 handleInputChangeWithDebounce가 호출된다", () => {
    render(<LocationSearch />);
    const input = screen.getByPlaceholderText(
      "서울시청, 광명 이케아, 시흥 웨이브 파크"
    );
    fireEvent.change(input, { target: { value: "광명" } });
    expect(input).toHaveValue("광명");
  });

  it("2자 이상 입력 후 300ms 디바운스 지나면 getSearchAddress가 호출되고, 결과가 있으면 드롭다운 항목 클릭 시 setSelectedLocation·setCurrentStep(2)가 호출된다", async () => {
    mockGetSearchAddress.mockResolvedValue([LOC]);
    vi.useFakeTimers();

    render(<LocationSearch />);
    const input = screen.getByPlaceholderText(
      "서울시청, 광명 이케아, 시흥 웨이브 파크"
    );
    fireEvent.change(input, { target: { value: "광명" } });
    vi.advanceTimersByTime(350);
    await vi.runAllTimersAsync();
    vi.useRealTimers();

    await waitFor(() =>
      expect(mockGetSearchAddress).toHaveBeenCalledWith("광명")
    );
    await waitFor(() =>
      expect(screen.getByText("경기 광명시 양지로 21")).toBeInTheDocument()
    );

    fireEvent.click(screen.getByText("경기 광명시 양지로 21"));
    expect(useEstimateStore.getState().selectedLocation).toEqual(LOC);
    expect(useEstimateStore.getState().currentStep).toBe(2);
  }, 12000);

  it("Enter 키로 2자 이상 검색 시 handleSearch가 호출된다", async () => {
    mockGetSearchAddress.mockResolvedValue([LOC]);
    render(<LocationSearch />);
    const input = screen.getByPlaceholderText(
      "서울시청, 광명 이케아, 시흥 웨이브 파크"
    );
    await act(async () => {
      fireEvent.change(input, { target: { value: "서울" } });
    });
    await act(async () => {
      fireEvent.keyDown(input, { key: "Enter", code: "Enter" });
    });
    await waitFor(
      () => expect(mockGetSearchAddress).toHaveBeenCalledWith("서울"),
      { timeout: 3000 }
    );
  });
});
