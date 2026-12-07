import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useWindowManager, WindowManager } from "@src/shared";

describe("useWindowManager", () => {
  const byName = new Map<
    string,
    {
      onmessage: ((e: { data: unknown }) => void) | null;
      postMessage: (d: unknown) => void;
      close: () => void;
    }[]
  >();

  function createMockBC(name: string) {
    let list = byName.get(name);
    if (!list) {
      list = [];
      byName.set(name, list);
    }
    const entry = {
      onmessage: null as ((e: { data: unknown }) => void) | null,
      postMessage(d: unknown) {
        (byName.get(name) || []).forEach(e => {
          if (e !== entry && e.onmessage) e.onmessage({ data: d });
        });
      },
      close() {
        const L = byName.get(name) || [];
        const i = L.indexOf(entry);
        if (i >= 0) L.splice(i, 1);
      },
    };
    list.push(entry);
    return entry;
  }

  let origBC: typeof globalThis.BroadcastChannel;

  beforeEach(() => {
    byName.clear();
    origBC = globalThis.BroadcastChannel;
    vi.stubGlobal("BroadcastChannel", function (n: string) {
      return createMockBC(n);
    });
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    window.dispatchEvent(new Event("beforeunload"));
    vi.stubGlobal("BroadcastChannel", origBC);
    vi.restoreAllMocks();
  });

  it("window가 있을 때 waitForInitialization 후 isInitialized가 true가 된다", async () => {
    function Test() {
      const w = useWindowManager("uwm-1");
      return (
        <span data-testid="init">{w.isInitialized ? "ok" : "loading"}</span>
      );
    }
    render(<Test />);
    expect(screen.getByTestId("init")).toHaveTextContent("loading");
    await waitFor(
      () => expect(screen.getByTestId("init")).toHaveTextContent("ok"),
      { timeout: 2000 }
    );
  });

  it("hasOtherWindows, activeWindowCount, isLaterWindow을 반환한다", async () => {
    function Test() {
      const w = useWindowManager("uwm-2");
      return (
        <span data-testid="vals">
          {w.isInitialized
            ? [w.hasOtherWindows, w.activeWindowCount, w.isLaterWindow].join(
                ","
              )
            : "..."}
        </span>
      );
    }
    render(<Test />);
    await waitFor(
      () => {
        const t = screen.getByTestId("vals").textContent;
        expect(t).not.toBe("...");
        expect(t).toMatch(/false|true/);
        expect(t).toMatch(/\d+/);
      },
      { timeout: 2000 }
    );
  });

  it("onNewWindow가 반환한 구독 해제를 호출해도 에러가 나지 않는다", () => {
    const onNew = vi.fn();
    function Test() {
      const w = useWindowManager("uwm-3");
      const unsubRef = useRef<(() => void) | null>(null);
      if (!unsubRef.current) unsubRef.current = w.onNewWindow(onNew);
      return (
        <button type="button" onClick={() => unsubRef.current?.()}>
          unsub
        </button>
      );
    }
    render(<Test />);
    fireEvent.click(screen.getByRole("button", { name: /unsub/i }));
  });

  it("getInstance가 null을 반환하면 manager가 null이 되어 hasOtherWindows가 초기값이다", () => {
    const spy = vi
      .spyOn(WindowManager, "getInstance")
      .mockReturnValue(null as unknown as WindowManager);
    function Test() {
      const w = useWindowManager("x");
      return <span data-testid="h">{String(w.hasOtherWindows)}</span>;
    }
    render(<Test />);
    expect(screen.getByTestId("h").textContent).toBe("false");
    spy.mockRestore();
  });
});
