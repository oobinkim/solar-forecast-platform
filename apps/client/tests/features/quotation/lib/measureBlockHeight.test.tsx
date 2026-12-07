import { beforeEach, describe, expect, it, vi } from "vitest";

import { measureBlockHeight, measureBlocks } from "@src/features";

const mockCreateRoot = vi.hoisted(() => vi.fn());

vi.mock("react-dom/client", () => ({
  createRoot: (...args: unknown[]) => mockCreateRoot(...args),
}));

const RECT_DEFAULT = {
  height: 100,
  width: 100,
  top: 0,
  left: 0,
  bottom: 100,
  right: 100,
  x: 0,
  y: 0,
  toJSON: () => ({}),
} as DOMRect;

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
    RECT_DEFAULT
  );
  Object.defineProperty(document, "fonts", {
    value: { ready: Promise.resolve() },
    configurable: true,
  });
  vi.stubGlobal("requestAnimationFrame", (cb: () => void) => {
    queueMicrotask(cb);
    return 0;
  });

  mockCreateRoot.mockImplementation((container: HTMLDivElement) => ({
    render: () => {
      const div = document.createElement("div");
      container.appendChild(div);
    },
    unmount: vi.fn(),
  }));
});

describe("measureBlockHeight", () => {
  it("블록 렌더 후 getBoundingClientRect 기반 height, isTooLarge 반환", async () => {
    const block = { id: "b1", content: <div>a</div> };
    const out = await measureBlockHeight(block, 1000);
    expect(out.blockId).toBe("b1");
    expect(out.height).toBe(100);
    expect(out.isTooLarge).toBe(false);
  });

  it("height > maxUsableHeight이면 isTooLarge true", async () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
      ...RECT_DEFAULT,
      height: 1500,
      bottom: 1500,
    } as DOMRect);

    const block = { id: "tall", content: <div>tall</div> };
    const out = await measureBlockHeight(block, 1000);
    expect(out.isTooLarge).toBe(true);
    expect(out.height).toBe(1500);
  });
});

describe("measureBlocks", () => {
  it("여러 블록 순차 측정 후 Map 반환", async () => {
    const blocks = [
      { id: "a", content: <span>A</span> },
      { id: "b", content: <span>B</span> },
    ];
    const map = await measureBlocks(blocks, 1000);
    expect(map.size).toBe(2);
    expect(map.get("a")).toEqual(
      expect.objectContaining({ blockId: "a", height: 100, isTooLarge: false })
    );
    expect(map.get("b")).toEqual(
      expect.objectContaining({ blockId: "b", height: 100, isTooLarge: false })
    );
  });
});
