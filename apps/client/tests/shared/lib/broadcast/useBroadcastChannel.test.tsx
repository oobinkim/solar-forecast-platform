import { act, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createChannel, useBroadcastChannel } from "@src/shared";

describe("useBroadcastChannel", () => {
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
  });

  afterEach(() => {
    vi.stubGlobal("BroadcastChannel", origBC);
  });

  it("createChannel로 채널을 만들고 subscribe한 type으로 수신한다", async () => {
    const cb = vi.fn();
    function Test() {
      useBroadcastChannel<{ v: number }>("uch", "ev", cb);
      return null;
    }
    render(<Test />);
    await act(async () => {
      await new Promise(r => setTimeout(r, 50));
    });
    const ch2 = createChannel<{ v: number }>("uch");
    ch2.post("ev", { v: 42 });
    await waitFor(() => {
      expect(cb).toHaveBeenCalledWith(
        expect.objectContaining({ type: "ev", data: { v: 42 } })
      );
    });
  });

  it("반환한 post로 발행하면 같은 name의 다른 구독자가 수신한다", async () => {
    const recv = vi.fn();
    let postFn: (data?: { v: number }) => void = () => {};
    function Sender() {
      const { post } = useBroadcastChannel<{ v: number }>(
        "uch2",
        "ev",
        () => {}
      );
      postFn = post;
      return null;
    }
    function Receiver() {
      useBroadcastChannel<{ v: number }>("uch2", "ev", recv);
      return null;
    }
    render(
      <>
        <Sender />
        <Receiver />
      </>
    );
    await act(async () => {
      await new Promise(r => setTimeout(r, 50));
    });
    act(() => {
      postFn({ v: 99 });
    });
    await waitFor(() => {
      expect(recv).toHaveBeenCalledWith(
        expect.objectContaining({ type: "ev", data: { v: 99 } })
      );
    });
  });

  it("언마운트 시 cleanup으로 구독 해제 및 close 후에는 수신하지 않는다", async () => {
    const cb = vi.fn();
    function Test() {
      useBroadcastChannel("uch3", "ev", cb);
      return null;
    }
    const { unmount } = render(<Test />);
    await act(async () => {
      await new Promise(r => setTimeout(r, 50));
    });
    const ch2 = createChannel("uch3");
    ch2.post("ev", { x: 1 });
    await waitFor(() => {
      expect(cb).toHaveBeenCalled();
    });
    cb.mockClear();
    unmount();
    await act(async () => {
      await new Promise(r => setTimeout(r, 10));
    });
    ch2.post("ev", { x: 2 });
    await act(async () => {
      await new Promise(r => setTimeout(r, 50));
    });
    expect(cb).not.toHaveBeenCalled();
  });
});
