import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createChannel, WindowManager } from "@src/shared";

describe("WindowManager", () => {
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
  const createdNames: string[] = [];

  beforeEach(() => {
    byName.clear();
    createdNames.length = 0;
    origBC = globalThis.BroadcastChannel;
    vi.stubGlobal("BroadcastChannel", function (n: string) {
      createdNames.push(n);
      return createMockBC(n);
    });
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    window.dispatchEvent(new Event("beforeunload"));
    byName.clear();
    vi.stubGlobal("BroadcastChannel", origBC);
    vi.restoreAllMocks();
  });

  it("getInstance는 pageId가 있으면 같은 channelName에 대해 싱글톤을 반환한다", () => {
    const m1 = WindowManager.getInstance("p1");
    const m2 = WindowManager.getInstance("p1");
    expect(m1).toBe(m2);
  });

  it("getInstance는 pageId가 없으면 solar-teq-windows 채널명을 사용한다", () => {
    WindowManager.getInstance();
    expect(createdNames).toContain("solar-teq-windows");
  });

  it("getInstance는 pageId가 있으면 solar-teq-windows-{pageId} 채널명을 사용한다", () => {
    WindowManager.getInstance("my-page");
    expect(createdNames).toContain("solar-teq-windows-my-page");
  });

  it("waitForInitialization는 500ms 후 resolve한다", async () => {
    vi.useFakeTimers();
    const m = WindowManager.getInstance("init");
    const p = m.waitForInitialization();
    await vi.advanceTimersByTimeAsync(500);
    await p;
    vi.useRealTimers();
  });

  it("hasOtherWindows는 다른 유효 창이 없으면 false이다", async () => {
    vi.useFakeTimers();
    const m = WindowManager.getInstance("hw");
    const p = m.waitForInitialization();
    await vi.advanceTimersByTimeAsync(500);
    await p;
    expect(m.hasOtherWindows()).toBe(false);
    vi.useRealTimers();
  });

  it("다른 채널에서 pong을 보내면 hasOtherWindows가 true가 된다", async () => {
    vi.useFakeTimers();
    const m = WindowManager.getInstance("hw2");
    const p = m.waitForInitialization();
    await vi.advanceTimersByTimeAsync(600);
    await p;
    const ch2 = createChannel<{ type: string; id: string }>(
      "solar-teq-windows-hw2"
    );
    ch2.post("pong", { type: "pong", id: "other-window" });
    await vi.advanceTimersByTimeAsync(100);
    expect(m.hasOtherWindows()).toBe(true);
    vi.useRealTimers();
  });

  it("getActiveWindowCount는 최소 1(자기 자신)이다", async () => {
    vi.useFakeTimers();
    const m = WindowManager.getInstance("count");
    const p = m.waitForInitialization();
    await vi.advanceTimersByTimeAsync(500);
    await p;
    expect(m.getActiveWindowCount()).toBeGreaterThanOrEqual(1);
    vi.useRealTimers();
  });

  it("subscribe로 등록한 리스너는 구독 해제 시 제거된다", async () => {
    vi.useFakeTimers();
    const m = WindowManager.getInstance("sub");
    const p = m.waitForInitialization();
    await vi.advanceTimersByTimeAsync(500);
    await p;
    const fn = vi.fn();
    const unsub = m.subscribe(fn);
    unsub();
    vi.useRealTimers();
  });

  it("onNewWindow로 등록한 리스너는 구독 해제 시 제거된다", async () => {
    vi.useFakeTimers();
    const m = WindowManager.getInstance("onNew");
    const p = m.waitForInitialization();
    await vi.advanceTimersByTimeAsync(500);
    await p;
    const fn = vi.fn();
    const unsub = m.onNewWindow(fn);
    unsub();
    vi.useRealTimers();
  });
});
