import { render, screen } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockUseEstimateStore = vi.fn();

vi.mock("@src/entities", () => ({
  useEstimateStore: (selector: (s: { currentStep: number }) => unknown) =>
    mockUseEstimateStore(selector),
}));

vi.mock("@src/features", async importOriginal => {
  const mod = await importOriginal<typeof import("@src/features")>();
  return {
    ...mod,
    LocationSearch: () =>
      createElement("div", { "data-testid": "LocationSearch" }),
    WebLayout: ({ children }: { children: ReactNode }) =>
      createElement("div", { "data-testid": "WebLayout" }, children),
    Step1LocationList: () => createElement("div", { "data-testid": "Step1" }),
    Step2DrawPolygon: () => createElement("div", { "data-testid": "Step2" }),
    Step3Form: () => createElement("div", { "data-testid": "Step3" }),
  };
});

import { WebUi } from "@src/widgets";

describe("WebUi", () => {
  beforeEach(() => {
    mockUseEstimateStore.mockImplementation(
      (selector: (s: { currentStep: number }) => unknown) =>
        selector({ currentStep: 1 })
    );
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("WebLayout, LocationSearch, currentStep 1일 때 Step1LocationList를 렌더한다", () => {
    mockUseEstimateStore.mockImplementation(
      (sel: (s: { currentStep: number }) => unknown) => sel({ currentStep: 1 })
    );
    render(<WebUi />);
    expect(screen.getByTestId("WebLayout")).toBeInTheDocument();
    expect(screen.getByTestId("LocationSearch")).toBeInTheDocument();
    expect(screen.getByTestId("Step1")).toBeInTheDocument();
    expect(screen.queryByTestId("Step2")).not.toBeInTheDocument();
    expect(screen.queryByTestId("Step3")).not.toBeInTheDocument();
  });

  it("currentStep 2일 때 Step2DrawPolygon를 렌더한다", () => {
    mockUseEstimateStore.mockImplementation(
      (sel: (s: { currentStep: number }) => unknown) => sel({ currentStep: 2 })
    );
    render(<WebUi />);
    expect(screen.getByTestId("Step2")).toBeInTheDocument();
    expect(screen.queryByTestId("Step1")).not.toBeInTheDocument();
    expect(screen.queryByTestId("Step3")).not.toBeInTheDocument();
  });

  it("currentStep 3일 때 Step3Form을 렌더한다", () => {
    mockUseEstimateStore.mockImplementation(
      (sel: (s: { currentStep: number }) => unknown) => sel({ currentStep: 3 })
    );
    render(<WebUi />);
    expect(screen.getByTestId("Step3")).toBeInTheDocument();
    expect(screen.queryByTestId("Step1")).not.toBeInTheDocument();
    expect(screen.queryByTestId("Step2")).not.toBeInTheDocument();
  });

  it("currentStep이 1,2,3이 아니면(예: 4) Step 컴포넌트는 렌더되지 않는다", () => {
    mockUseEstimateStore.mockImplementation(
      (sel: (s: { currentStep: number }) => unknown) => sel({ currentStep: 4 })
    );
    render(<WebUi />);
    expect(screen.getByTestId("WebLayout")).toBeInTheDocument();
    expect(screen.queryByTestId("Step1")).not.toBeInTheDocument();
    expect(screen.queryByTestId("Step2")).not.toBeInTheDocument();
    expect(screen.queryByTestId("Step3")).not.toBeInTheDocument();
  });
});
