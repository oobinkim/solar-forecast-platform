import { beforeEach, describe, expect, it, vi } from "vitest";

import { buildPdfPages } from "@src/features";

const mockMeasureBlocks = vi.hoisted(() => vi.fn());

vi.mock("@src/features/quotation/lib/measureBlockHeight", () => ({
  measureBlocks: (...args: unknown[]) => mockMeasureBlocks(...args),
  measureBlockHeight: vi.fn(),
}));

const FIXED = [
  { key: "page-1", blocks: [{ id: "h", content: <div /> }] },
  { key: "page-2", blocks: [{ id: "s", content: <div /> }] },
] as const;

describe("buildPdfPages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("dynamicBlocks가 비어 있으면 fixedPages 그대로 반환", async () => {
    const out = await buildPdfPages({
      fixedPages: FIXED,
      dynamicBlocks: [],
      maxUsableHeight: 1000,
    });
    expect(out).toEqual(FIXED);
    expect(mockMeasureBlocks).not.toHaveBeenCalled();
  });

  it("dynamicBlocks 기본값이면 fixedPages 그대로 반환", async () => {
    const out = await buildPdfPages({
      fixedPages: FIXED,
      maxUsableHeight: 1000,
    });
    expect(out).toEqual(FIXED);
    expect(mockMeasureBlocks).not.toHaveBeenCalled();
  });

  it("measureBlocks 반환으로 동적 페이지 패킹: 한 페이지에 다 들어가면 page-3 하나", async () => {
    const b1 = { id: "b1", content: <span>1</span> };
    const b2 = { id: "b2", content: <span>2</span> };
    mockMeasureBlocks.mockResolvedValue(
      new Map([
        ["b1", { blockId: "b1", height: 100, isTooLarge: false }],
        ["b2", { blockId: "b2", height: 100, isTooLarge: false }],
      ])
    );
    const out = await buildPdfPages({
      fixedPages: FIXED,
      dynamicBlocks: [b1, b2],
      maxUsableHeight: 500,
    });
    expect(mockMeasureBlocks).toHaveBeenCalledWith([b1, b2], 500);
    expect(out).toHaveLength(3);
    expect(out[0].key).toBe("page-1");
    expect(out[1].key).toBe("page-2");
    expect(out[2].key).toBe("page-3");
    expect(out[2].blocks.map(x => x.id)).toEqual(["b1", "b2"]);
  });

  it("블록 합이 maxUsableHeight 초과 시 새 페이지로 분리", async () => {
    const b1 = { id: "b1", content: <span>1</span> };
    const b2 = { id: "b2", content: <span>2</span> };
    mockMeasureBlocks.mockResolvedValue(
      new Map([
        ["b1", { blockId: "b1", height: 400, isTooLarge: false }],
        ["b2", { blockId: "b2", height: 400, isTooLarge: false }],
      ])
    );
    const out = await buildPdfPages({
      fixedPages: FIXED,
      dynamicBlocks: [b1, b2],
      maxUsableHeight: 450,
    });
    expect(out).toHaveLength(4);
    expect(out[2].key).toBe("page-3");
    expect(out[2].blocks.map(x => x.id)).toEqual(["b1"]);
    expect(out[3].key).toBe("page-4");
    expect(out[3].blocks.map(x => x.id)).toEqual(["b2"]);
  });

  it("isTooLarge면 fallback 블록 단일 페이지 생성", async () => {
    const b1 = { id: "big", content: <span>X</span> };
    mockMeasureBlocks.mockResolvedValue(
      new Map([
        [
          "big",
          {
            blockId: "big",
            height: 2000,
            isTooLarge: true,
          },
        ],
      ])
    );
    const out = await buildPdfPages({
      fixedPages: FIXED,
      dynamicBlocks: [b1],
      maxUsableHeight: 1000,
    });
    expect(out).toHaveLength(3);
    expect(out[2].blocks).toHaveLength(1);
    expect(out[2].blocks[0].id).toBe("big-fallback");
    expect(out[2].blocks[0].content).toBeDefined();
  });

  it("measurement 없으면 해당 블록 스킵", async () => {
    const b1 = { id: "b1", content: <span>1</span> };
    const b2 = { id: "b2", content: <span>2</span> };
    mockMeasureBlocks.mockResolvedValue(
      new Map([["b1", { blockId: "b1", height: 100, isTooLarge: false }]])
    );
    const out = await buildPdfPages({
      fixedPages: FIXED,
      dynamicBlocks: [b1, b2],
      maxUsableHeight: 500,
    });
    expect(out).toHaveLength(3);
    expect(out[2].blocks.map(x => x.id)).toEqual(["b1"]);
  });
});
