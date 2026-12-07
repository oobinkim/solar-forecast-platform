import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { useEstimateStore } from "@src/entities";
import { Step1LocationList } from "@src/features";

const LOC1 = {
  id: "1",
  name: "경기 광명시 양지로 21",
  address: "경기 광명시 양지로 21",
  zipCode: "14345",
  lat: 37.4,
  lng: 126.8,
};

const LOC2 = {
  id: "2",
  name: "서울시청",
  address: "서울 중구 세종대로 110",
  zipCode: "04524",
  lat: 37.57,
  lng: 126.98,
};

describe("Step1LocationList", () => {
  beforeEach(() => {
    useEstimateStore.getState().resetStore();
  });

  afterEach(() => {
    useEstimateStore.getState().resetStore();
  });

  it("hasSearchedLocation과 isLocationSearchLoading이 모두 false면 null을 반환한다", () => {
    const { container } = render(<Step1LocationList />);
    expect(container.firstChild).toBeNull();
  });

  it("isLocationSearchLoading이 true면 로딩 영역을 렌더하고 결과 목록·empty 메시지는 없다", () => {
    useEstimateStore.setState({ isLocationSearchLoading: true });
    render(<Step1LocationList />);
    expect(screen.queryByText("검색 결과가 없습니다.")).not.toBeInTheDocument();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("hasSearchedLocation이고 결과가 없으면 '검색 결과가 없습니다'를 보여준다", () => {
    useEstimateStore.setState({
      hasSearchedLocation: true,
      isLocationSearchLoading: false,
      locationResults: [],
    });
    render(<Step1LocationList />);
    expect(screen.getByText("검색 결과가 없습니다.")).toBeInTheDocument();
  });

  it("hasSearchedLocation이고 결과가 있으면 목록을 렌더하고 클릭 시 setSelectedLocation·setLocationSearchText·nextStep을 호출한다", () => {
    useEstimateStore.setState({
      hasSearchedLocation: true,
      isLocationSearchLoading: false,
      locationResults: [LOC1, LOC2],
    });
    render(<Step1LocationList />);
    expect(
      screen.getByRole("listbox", { name: "검색 결과 목록" })
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(/경기 광명시 양지로 21/).length
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("서울시청")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("option", { name: /서울시청/ }));
    const state = useEstimateStore.getState();
    expect(state.selectedLocation).toEqual(LOC2);
    expect(state.locationSearchText).toBe("서울시청");
    expect(state.currentStep).toBe(2);
  });

  it("role=listbox, aria-label과 option 항목을 가진다", () => {
    useEstimateStore.setState({
      hasSearchedLocation: true,
      isLocationSearchLoading: false,
      locationResults: [LOC1],
    });
    render(<Step1LocationList />);
    const list = screen.getByRole("listbox", { name: "검색 결과 목록" });
    expect(list).toBeInTheDocument();
    expect(screen.getByRole("option")).toBeInTheDocument();
  });
});
