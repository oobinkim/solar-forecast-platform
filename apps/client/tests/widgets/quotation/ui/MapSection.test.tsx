import { render, screen, waitFor } from "@testing-library/react";
import { createElement, useEffect } from "react";
import { describe, expect, it, vi } from "vitest";

const mockUseQuotationData = vi.fn();
const mockCalculateTotalCapacity = vi.fn(
  (n: number) => `${(n * 0.45).toFixed(2)}kW`
);

vi.mock("@src/features", async importOriginal => {
  const mod = await importOriginal<typeof import("@src/features")>();
  return {
    ...mod,
    useQuotationData: (...args: unknown[]) => mockUseQuotationData(...args),
    calculateTotalCapacity: (n: number) => mockCalculateTotalCapacity(n),
  };
});

vi.mock("@src/widgets/map", async importOriginal => {
  const mod = await importOriginal<typeof import("@src/widgets/map")>();
  const MockMapView = (props: {
    onPanelLayoutCalculated?: (totalPanels: number, _result: unknown) => void;
  }) => {
    useEffect(() => {
      props.onPanelLayoutCalculated?.(0, {});
    }, [props.onPanelLayoutCalculated]);
    return createElement("div", { "data-testid": "MapView" }, "MapView");
  };
  return { ...mod, MapView: MockMapView };
});

import { MapSection } from "@src/widgets";

const QUOTATION = {
  location: {
    id: "id",
    name: "장소",
    address: "서울시 강남구",
    zipCode: "06000",
    lat: 37.5,
    lng: 127,
    detailedAddress: "상세주소",
  },
  polygon: [[{ lat: 37.5, lng: 127 }]],
  panelLayout: null,
  totalPanels: 10,
  mapType: "normal" as const,
};

describe("MapSection", () => {
  it("quotationData가 없으면 '견적 데이터를 불러오는 중...'을 렌더한다", () => {
    mockUseQuotationData.mockReturnValue({ data: null });
    render(<MapSection />);
    expect(
      screen.getByText("견적 데이터를 불러오는 중...")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "예상 배치 도면" })
    ).toBeInTheDocument();
  });

  it("quotationData가 있으면 MapView, 설치주소·계약기간·리스단가·설치용량을 렌더한다", () => {
    mockUseQuotationData.mockReturnValue({ data: QUOTATION });
    mockCalculateTotalCapacity.mockReturnValue("4.50kW");
    render(<MapSection />);
    expect(screen.getByTestId("MapView")).toBeInTheDocument();
    expect(screen.getByText("설치 주소")).toBeInTheDocument();
    expect(screen.getByText("서울시 강남구 상세주소")).toBeInTheDocument();
    expect(screen.getByText("계약 기간")).toBeInTheDocument();
    expect(screen.getByText("20년")).toBeInTheDocument();
    expect(screen.getByText("리스 단가")).toBeInTheDocument();
    expect(screen.getByText("149원 / kWh")).toBeInTheDocument();
    expect(screen.getByText("설치 용량")).toBeInTheDocument();
    expect(screen.getByText("4.50kW")).toBeInTheDocument();
    expect(mockCalculateTotalCapacity).toHaveBeenCalledWith(10);
  });

  it("onPanelRendered가 전달되면 MapView의 onPanelLayoutCalculated 호출 시 콜백이 실행된다", async () => {
    mockUseQuotationData.mockReturnValue({ data: QUOTATION });
    const onPanelRendered = vi.fn();
    render(<MapSection onPanelRendered={onPanelRendered} />);
    await waitFor(() => {
      expect(onPanelRendered).toHaveBeenCalled();
    });
  });

  it("location.detailedAddress가 없거나 비면 설치 주소에 주소만 표시한다", () => {
    const q = {
      ...QUOTATION,
      location: {
        ...QUOTATION.location,
        detailedAddress: "",
      },
    };
    mockUseQuotationData.mockReturnValue({ data: q });
    mockCalculateTotalCapacity.mockReturnValue("4.50kW");
    render(<MapSection />);
    expect(screen.getByText("서울시 강남구")).toBeInTheDocument();
    expect(screen.queryByText(/상세주소/)).not.toBeInTheDocument();
  });
});
