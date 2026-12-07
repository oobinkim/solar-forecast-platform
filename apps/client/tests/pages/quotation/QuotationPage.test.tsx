import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const mockUseQuotationData = vi.fn(() => ({ data: { totalPanels: 10 } }));
const mockUseLeasePrice = vi.fn(() => ({
  leaseData: null,
  isLoading: false,
  hasDuplicateTab: false,
}));
vi.mock("@src/features", () => ({
  useQuotationData: () => mockUseQuotationData(),
  useLeasePrice: (n: number) => mockUseLeasePrice(n),
}));

vi.mock("@src/widgets", () => ({
  Header: () => <div data-testid="header">Header</div>,
  MapSection: ({ onPanelRendered }: { onPanelRendered?: () => void }) => (
    <div data-testid="map-section" onClick={() => onPanelRendered?.()}>
      MapSection
    </div>
  ),
  SavingsSection: () => <div data-testid="savings">SavingsSection</div>,
  ComparisonSection: () => (
    <div data-testid="comparison">ComparisonSection</div>
  ),
  PDFButton: () => <div data-testid="pdf-btn">PDFButton</div>,
  SplashQuotation: () => <div data-testid="splash">SplashQuotation</div>,
}));

import { render as customRender } from "@shared-test";
import QuotationPage from "@src/pages/quotation/QuotationPage";

describe("QuotationPage", () => {
  it("Header, MapSection, SavingsSection, ComparisonSection, PDFButton를 렌더한다", () => {
    customRender(<QuotationPage />);
    expect(screen.getByTestId("header")).toBeInTheDocument();
    expect(screen.getByTestId("map-section")).toBeInTheDocument();
    expect(screen.getByTestId("savings")).toBeInTheDocument();
    expect(screen.getByTestId("comparison")).toBeInTheDocument();
    expect(screen.getByTestId("pdf-btn")).toBeInTheDocument();
  });

  it("초기에는 SplashQuotation을 보여준다", () => {
    customRender(<QuotationPage />);
    expect(screen.getByTestId("splash")).toBeInTheDocument();
  });
});
