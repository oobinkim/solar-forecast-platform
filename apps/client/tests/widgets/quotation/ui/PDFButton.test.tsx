import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const alertShow = vi.hoisted(() => vi.fn());
const mockUseQuotationData = vi.hoisted(() => vi.fn());
const mockUseLeasePrice = vi.hoisted(() => vi.fn());
const mockUseTemplatePdfQuery = vi.hoisted(() => vi.fn());
const mockRenderMapToCanvas = vi.hoisted(() => vi.fn());
const mockCreateFixedPdfPages = vi.hoisted(() => vi.fn());
const mockBuildPdfPages = vi.hoisted(() => vi.fn());
const mockGeneratePDFByPages = vi.hoisted(() => vi.fn());
const mockMergeWithTemplate = vi.hoisted(() => vi.fn());
const mockCreateRoot = vi.hoisted(() => vi.fn());
const mockHtml2canvas = vi.hoisted(() => vi.fn());

vi.mock("@solarteq/design-system", async importOriginal => {
  const mod = await importOriginal<typeof import("@solarteq/design-system")>();
  return { ...mod, Alert: { show: alertShow } };
});

vi.mock("html2canvas", () => ({
  default: (...args: unknown[]) => mockHtml2canvas(...args),
}));

vi.mock("react-dom/client", () => ({
  createRoot: (...args: unknown[]) => mockCreateRoot(...args),
}));

vi.mock("@src/features", async importOriginal => {
  const mod = await importOriginal<typeof import("@src/features")>();
  return {
    ...mod,
    useQuotationData: (...args: unknown[]) => mockUseQuotationData(...args),
    useLeasePrice: (...args: unknown[]) => mockUseLeasePrice(...args),
    useTemplatePdfQuery: (...args: unknown[]) =>
      mockUseTemplatePdfQuery(...args),
    renderMapToCanvas: (...args: unknown[]) => mockRenderMapToCanvas(...args),
    createFixedPdfPages: (...args: unknown[]) =>
      mockCreateFixedPdfPages(...args),
    buildPdfPages: (...args: unknown[]) => mockBuildPdfPages(...args),
    generatePDFByPages: (...args: unknown[]) => mockGeneratePDFByPages(...args),
    mergeWithTemplate: (...args: unknown[]) => mockMergeWithTemplate(...args),
  };
});

import { PDFButton } from "@src/widgets";

const LEASE = {
  calculations: {
    total_kepco_20years: 1e8,
    total_lease_20years: 8e7,
    savings_20years: 2e7,
    savings_rate_lease_percent: 20,
  },
  total_savings: "2천만원",
  lease_rate: "100",
  kepco_rate: "120",
  yearly_breakdown: [
    { year: 1, kepco_cost: 5e6, lease_cost: 4e6 },
    { year: 2, kepco_cost: 5.1e6, lease_cost: 4e6 },
  ],
  chart_data: {
    lease: [{ id: "l1", name: "리스", lease: 4e6, KEPCO: 0 }],
    kepco: [{ id: "k1", name: "한전", lease: 0, KEPCO: 5e6 }],
  },
};

const QUOTATION_MIN = {
  location: null,
  polygon: [] as Array<Array<{ lat: number; lng: number }>>,
  panelLayout: null,
  totalPanels: 10,
  mapType: "normal" as const,
};

const QUOTATION_WITH_POLYGON = {
  ...QUOTATION_MIN,
  polygon: [[{ lat: 37.5, lng: 127 }]],
};

function setupSuccessMocks() {
  mockUseQuotationData.mockReturnValue({ data: QUOTATION_MIN });
  mockUseLeasePrice.mockReturnValue({ leaseData: LEASE });
  mockUseTemplatePdfQuery.mockReturnValue({ data: undefined });
  mockRenderMapToCanvas.mockResolvedValue("data:image/png;base64,ok");
  mockCreateFixedPdfPages.mockReturnValue([
    { key: "page-1", blocks: [] },
    { key: "page-2", blocks: [] },
  ]);
  mockBuildPdfPages.mockResolvedValue([
    { key: "page-1", blocks: [] },
    { key: "page-2", blocks: [] },
  ]);
  mockGeneratePDFByPages.mockResolvedValue(new ArrayBuffer(64));
  mockMergeWithTemplate.mockResolvedValue(new Uint8Array(64));
  const unmount = vi.fn();
  mockCreateRoot.mockReturnValue({
    render: vi.fn((el: { props?: { onRenderComplete?: () => void } }) => {
      el?.props?.onRenderComplete?.();
    }),
    unmount,
  });
  mockHtml2canvas.mockResolvedValue({
    toDataURL: () => "data:image/png;base64,x",
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockUseTemplatePdfQuery.mockReturnValue({ data: undefined });
  delete (window as Window & { __pdfMapInstance?: unknown }).__pdfMapInstance;
  if (typeof document.fonts?.ready === "undefined") {
    Object.defineProperty(document, "fonts", {
      value: { ready: Promise.resolve() },
      configurable: true,
    });
  }
  if (typeof window.requestAnimationFrame !== "function") {
    vi.stubGlobal("requestAnimationFrame", (cb: () => void) => {
      setImmediate(cb);
      return 0;
    });
  }
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("PDFButton", () => {
  it("quotationData 또는 leaseData가 없으면 Alert.show('데이터를 불러오는 중') 후 return", async () => {
    mockUseQuotationData.mockReturnValue({ data: null });
    mockUseLeasePrice.mockReturnValue({ leaseData: null });
    render(<PDFButton />);
    const btn = screen.getByRole("button", { name: /PDF로 저장하기/ });
    await userEvent.click(btn);
    expect(alertShow).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "오류",
        message: "데이터를 불러오는 중입니다.",
        confirmText: "확인",
      })
    );
    expect(mockGeneratePDFByPages).not.toHaveBeenCalled();
  });

  it("정상 흐름: createRoot·generatePDFByPages·다운로드, template 없으면 merge 미호출", async () => {
    setupSuccessMocks();
    mockUseTemplatePdfQuery.mockReturnValue({ data: undefined });
    render(<PDFButton />);
    const btn = screen.getByRole("button", { name: /PDF로 저장하기/ });
    await userEvent.click(btn);
    await waitFor(
      () => expect(screen.queryByText(/PDF 생성 중/)).not.toBeInTheDocument(),
      { timeout: 3000 }
    );
    expect(mockCreateRoot).toHaveBeenCalled();
    expect(mockGeneratePDFByPages).toHaveBeenCalled();
    expect(mockMergeWithTemplate).not.toHaveBeenCalled();
  });

  it("templatePdfBytes 있으면 mergeWithTemplate 호출", async () => {
    setupSuccessMocks();
    mockUseTemplatePdfQuery.mockReturnValue({
      data: new ArrayBuffer(32),
    });
    mockMergeWithTemplate.mockResolvedValue(new Uint8Array(64));
    render(<PDFButton />);
    await userEvent.click(
      screen.getByRole("button", { name: /PDF로 저장하기/ })
    );
    await waitFor(
      () => expect(screen.queryByText(/PDF 생성 중/)).not.toBeInTheDocument(),
      { timeout: 3000 }
    );
    expect(mockMergeWithTemplate).toHaveBeenCalledWith(
      expect.objectContaining({
        basePdfBytes: expect.any(ArrayBuffer),
        templatePdfBytes: expect.any(ArrayBuffer),
        metadata: expect.objectContaining({
          title: "SOLARTEQ 견적서",
          subject: "솔라테크 리스 견적서",
        }),
      })
    );
  });

  it("mergeWithTemplate throw 시 base PDF만 사용, Alert 없음", async () => {
    setupSuccessMocks();
    mockUseTemplatePdfQuery.mockReturnValue({ data: new ArrayBuffer(32) });
    mockMergeWithTemplate.mockRejectedValue(new Error("merge fail"));
    render(<PDFButton />);
    await userEvent.click(
      screen.getByRole("button", { name: /PDF로 저장하기/ })
    );
    await waitFor(
      () => expect(screen.queryByText(/PDF 생성 중/)).not.toBeInTheDocument(),
      { timeout: 3000 }
    );
    expect(mockMergeWithTemplate).toHaveBeenCalled();
    expect(alertShow).not.toHaveBeenCalled();
  });

  it("generatePDFByPages throw 시 catch에서 Alert.show('PDF 생성에 실패')", async () => {
    setupSuccessMocks();
    mockGeneratePDFByPages.mockRejectedValue(new Error("pdf fail"));
    render(<PDFButton />);
    await userEvent.click(
      screen.getByRole("button", { name: /PDF로 저장하기/ })
    );
    await waitFor(() => expect(alertShow).toHaveBeenCalled(), {
      timeout: 3000,
    });
    expect(alertShow).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "오류",
        message: "PDF 생성에 실패했습니다. 다시 시도해주세요.",
        confirmText: "확인",
      })
    );
  });

  it("polygon 있으면 renderMapToCanvas 호출", async () => {
    setupSuccessMocks();
    mockUseQuotationData.mockReturnValue({ data: QUOTATION_WITH_POLYGON });
    render(<PDFButton />);
    await userEvent.click(
      screen.getByRole("button", { name: /PDF로 저장하기/ })
    );
    await waitFor(
      () => expect(screen.queryByText(/PDF 생성 중/)).not.toBeInTheDocument(),
      { timeout: 3000 }
    );
    expect(mockRenderMapToCanvas).toHaveBeenCalledWith(
      expect.objectContaining({
        polygon: [[{ lat: 37.5, lng: 127 }]],
        width: 1600,
        height: 1200,
        backgroundColor: "#f5f5f5",
      })
    );
  });

  it("polygon 없으면 renderMapToCanvas 미호출, mapImageUrl PLACEHOLDER", async () => {
    setupSuccessMocks();
    mockUseQuotationData.mockReturnValue({ data: QUOTATION_MIN });
    render(<PDFButton />);
    await userEvent.click(
      screen.getByRole("button", { name: /PDF로 저장하기/ })
    );
    await waitFor(
      () => expect(screen.queryByText(/PDF 생성 중/)).not.toBeInTheDocument(),
      { timeout: 3000 }
    );
    expect(mockRenderMapToCanvas).not.toHaveBeenCalled();
    expect(mockCreateFixedPdfPages).toHaveBeenCalledWith(
      expect.objectContaining({
        mapImageUrl: "PLACEHOLDER",
      })
    );
  });

  it("finally: createRoot unmount 및 container removeChild", async () => {
    setupSuccessMocks();
    const unmount = vi.fn();
    mockCreateRoot.mockReturnValue({
      render: vi.fn((el: { props?: { onRenderComplete?: () => void } }) => {
        el?.props?.onRenderComplete?.();
      }),
      unmount,
    });
    const removeChildSpy = vi.spyOn(document.body, "removeChild");
    render(<PDFButton />);
    await userEvent.click(
      screen.getByRole("button", { name: /PDF로 저장하기/ })
    );
    await waitFor(
      () => expect(screen.queryByText(/PDF 생성 중/)).not.toBeInTheDocument(),
      { timeout: 3000 }
    );
    expect(unmount).toHaveBeenCalled();
    expect(removeChildSpy).toHaveBeenCalled();
    removeChildSpy.mockRestore();
  });
});
