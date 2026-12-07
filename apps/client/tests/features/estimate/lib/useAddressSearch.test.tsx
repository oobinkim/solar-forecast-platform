import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useEstimateStore } from "@src/entities";
import { useAddressSearch } from "@src/features";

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

function TestSearch() {
  const r = useAddressSearch();
  return (
    <div>
      <input
        data-testid="input"
        value={r.locationSearchText}
        onChange={e => r.handleInputChange(e.target.value)}
      />
      <input
        data-testid="debounce"
        onChange={e => r.handleInputChangeWithDebounce(e.target.value)}
      />
      <button type="button" onClick={() => r.handleSearch("검색어")}>
        search
      </button>
      <button
        type="button"
        onClick={() => r.handleSearch("ab", { isDropdown: true })}
      >
        searchDropdown
      </button>
      <button
        type="button"
        onClick={() => r.handleSearch("x", { isDropdown: true })}
      >
        searchShort
      </button>
      <button type="button" onClick={() => r.handleSelectLocation(LOC)}>
        select
      </button>
      <button type="button" onClick={r.cancelPendingSearch}>
        cancel
      </button>
      <button type="button" onClick={r.closeDropdown}>
        close
      </button>
      <span data-testid="loading">{String(r.isLocationSearchLoading)}</span>
      <span data-testid="results">{r.results.length}</span>
    </div>
  );
}

describe("useAddressSearch", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useEstimateStore.getState().resetStore();
    mockGetSearchAddress.mockResolvedValue([]);
  });

  afterEach(() => {
    useEstimateStore.getState().resetStore();
  });

  it("handleSearch(query, { isDropdown: true })에서 query가 2자 미만이면 getSearchAddress를 호출하지 않고 results만 비운다", async () => {
    render(<TestSearch />);
    fireEvent.click(screen.getByRole("button", { name: /searchShort/i }));
    await Promise.resolve();
    expect(mockGetSearchAddress).not.toHaveBeenCalled();
    expect(screen.getByTestId("results")).toHaveTextContent("0");
  });

  it("handleSearch(2자 이상, { isDropdown: true })는 getSearchAddress를 호출하고 results에 설정한다", async () => {
    mockGetSearchAddress.mockResolvedValue([LOC]);
    render(<TestSearch />);
    fireEvent.click(screen.getByRole("button", { name: /searchDropdown/i }));
    await waitFor(() =>
      expect(mockGetSearchAddress).toHaveBeenCalledWith("ab")
    );
    expect(screen.getByTestId("results")).toHaveTextContent("1");
  });

  it("handleSearch(2자 이상, isDropdown 미지정)는 setLocationResults·setHasSearchedLocation을 호출하고 로딩 후 해제한다", async () => {
    mockGetSearchAddress.mockResolvedValue([LOC]);
    render(<TestSearch />);
    fireEvent.click(screen.getByRole("button", { name: /^search$/i }));
    await waitFor(() =>
      expect(screen.getByTestId("loading")).toHaveTextContent("false")
    );
    expect(mockGetSearchAddress).toHaveBeenCalledWith("검색어");
    expect(useEstimateStore.getState().locationResults).toHaveLength(1);
    expect(useEstimateStore.getState().hasSearchedLocation).toBe(true);
  });

  it("handleSelectLocation은 setSelectedLocation·setLocationSearchText·setDropdownResults([])를 반영한다", () => {
    render(<TestSearch />);
    fireEvent.click(screen.getByRole("button", { name: /select/i }));
    expect(useEstimateStore.getState().selectedLocation).toEqual(LOC);
    expect(useEstimateStore.getState().locationSearchText).toBe(LOC.name);
    expect(screen.getByTestId("results")).toHaveTextContent("0");
  });

  it("handleInputChange 빈 값이면 setLocationResults·setDropdownResults가 비워진다", () => {
    useEstimateStore.setState({
      locationResults: [LOC as never],
      locationSearchText: "기존",
    });
    render(<TestSearch />);
    fireEvent.change(screen.getByTestId("input"), { target: { value: "" } });
    expect(useEstimateStore.getState().locationResults).toEqual([]);
    expect(screen.getByTestId("results")).toHaveTextContent("0");
  });

  it("closeDropdown은 results를 비운다", async () => {
    mockGetSearchAddress.mockResolvedValue([LOC]);
    render(<TestSearch />);
    fireEvent.click(screen.getByRole("button", { name: /searchDropdown/i }));
    await waitFor(() =>
      expect(screen.getByTestId("results")).toHaveTextContent("1")
    );
    fireEvent.click(screen.getByRole("button", { name: /close/i }));
    expect(screen.getByTestId("results")).toHaveTextContent("0");
  });

  it("handleInputChangeWithDebounce 2자 이상이면 300ms 후 getSearchAddress를 호출한다", async () => {
    vi.useFakeTimers();
    mockGetSearchAddress.mockResolvedValue([LOC]);
    render(<TestSearch />);
    fireEvent.change(screen.getByTestId("debounce"), {
      target: { value: "광명" },
    });
    expect(mockGetSearchAddress).not.toHaveBeenCalled();
    vi.advanceTimersByTime(300);
    await vi.runAllTimersAsync();
    expect(mockGetSearchAddress).toHaveBeenCalledWith("광명");
    vi.useRealTimers();
  });
});
