import { beforeEach, describe, expect, it, vi } from "vitest";

import { generatePDFByPages } from "@src/features";

const mockHtml2canvas = vi.hoisted(() => vi.fn());
const mockPdfOutput = vi.hoisted(() => vi.fn());

vi.mock("html2canvas", () => ({
  default: (...args: unknown[]) => mockHtml2canvas(...args),
}));

vi.mock("jspdf", () => ({
  default: class MockJsPDF {
    addPage = vi.fn();
    addImage = vi.fn();
    output = mockPdfOutput;
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  mockHtml2canvas.mockResolvedValue({
    toDataURL: () => "data:image/png;base64,x",
  });
  mockPdfOutput.mockReturnValue(new ArrayBuffer(64));
});

describe("generatePDFByPages", () => {
  it("페이지별 html2canvas 후 ArrayBuffer 반환, onProgress 호출", async () => {
    const container = document.createElement("div");
    const p1 = document.createElement("div");
    p1.setAttribute("data-page-key", "page-1");
    const p2 = document.createElement("div");
    p2.setAttribute("data-page-key", "page-2");
    container.appendChild(p1);
    container.appendChild(p2);

    const onProgress = vi.fn();
    const out = await generatePDFByPages({
      container,
      pages: [
        { key: "page-1", blocks: [] },
        { key: "page-2", blocks: [] },
      ],
      onProgress,
    });

    expect(out).toBeInstanceOf(ArrayBuffer);
    expect(out.byteLength).toBeGreaterThan(0);
    expect(mockHtml2canvas).toHaveBeenCalledTimes(2);
    expect(onProgress).toHaveBeenCalledWith(100);
  });

  it("data-page-key 요소가 없으면 해당 페이지 스킵", async () => {
    const container = document.createElement("div");
    const p1 = document.createElement("div");
    p1.setAttribute("data-page-key", "page-1");
    container.appendChild(p1);

    const out = await generatePDFByPages({
      container,
      pages: [
        { key: "page-1", blocks: [] },
        { key: "page-missing", blocks: [] },
      ],
    });

    expect(mockHtml2canvas).toHaveBeenCalledTimes(1);
    expect(out).toBeInstanceOf(ArrayBuffer);
  });

  it("page-1일 때 300ms 대기 후 캡처", async () => {
    vi.useFakeTimers();
    const container = document.createElement("div");
    const p1 = document.createElement("div");
    p1.setAttribute("data-page-key", "page-1");
    container.appendChild(p1);

    const p = generatePDFByPages({
      container,
      pages: [{ key: "page-1", blocks: [] }],
    });
    await vi.advanceTimersByTimeAsync(400);
    const out = await p;

    expect(mockHtml2canvas).toHaveBeenCalledTimes(1);
    expect(out).toBeInstanceOf(ArrayBuffer);
    vi.useRealTimers();
  });
});
