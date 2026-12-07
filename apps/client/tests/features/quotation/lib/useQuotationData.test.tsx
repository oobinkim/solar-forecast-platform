import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const mockLoadQuotationData = vi.fn();

vi.mock("@src/features/quotation/lib/quotationStorage", () => ({
  loadQuotationData: (...args: unknown[]) => mockLoadQuotationData(...args),
  saveQuotationData: vi.fn(),
  clearQuotationData: vi.fn(),
}));

import { useQuotationData } from "@src/features";

const MOCK_DATA = {
  location: null,
  polygon: [] as Array<Array<{ lat: number; lng: number }>>,
  panelLayout: null,
  totalPanels: 10,
  mapType: "normal" as const,
};

function TestComponent() {
  const { data, isLoading, error } = useQuotationData();
  return (
    <div>
      <span data-testid="loading">{String(isLoading)}</span>
      <span data-testid="data">{data ? "ok" : "null"}</span>
      <span data-testid="error">{error ?? "none"}</span>
    </div>
  );
}

describe("useQuotationData", () => {
  it("loadQuotationData가 null을 반환하면 data는 null, isLoading은 false", async () => {
    mockLoadQuotationData.mockReturnValue(null);
    render(<TestComponent />);
    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });
    expect(screen.getByTestId("data")).toHaveTextContent("null");
    expect(screen.getByTestId("error")).toHaveTextContent("none");
  });

  it("loadQuotationData가 데이터를 반환하면 data에 설정, isLoading false", async () => {
    mockLoadQuotationData.mockReturnValue(MOCK_DATA);
    render(<TestComponent />);
    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });
    expect(screen.getByTestId("data")).toHaveTextContent("ok");
    expect(screen.getByTestId("error")).toHaveTextContent("none");
  });

  it("loadQuotationData가 throw하면 error 설정, data null", async () => {
    const err = new Error("storage error");
    mockLoadQuotationData.mockImplementation(() => {
      throw err;
    });
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    render(<TestComponent />);

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });
    expect(screen.getByTestId("data")).toHaveTextContent("null");
    expect(screen.getByTestId("error")).toHaveTextContent("storage error");

    consoleSpy.mockRestore();
  });

  it("throw된 값이 Error가 아니면 error는 'Failed to load data'", async () => {
    mockLoadQuotationData.mockImplementation(() => {
      throw "plain string";
    });
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    render(<TestComponent />);

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });
    expect(screen.getByTestId("error")).toHaveTextContent(
      "Failed to load data"
    );

    consoleSpy.mockRestore();
  });
});
