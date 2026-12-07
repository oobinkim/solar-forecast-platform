import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createChannel, TypedBroadcastChannel } from "@src/shared";

describe("TypedBroadcastChannel / createChannel", () => {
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
    origBC = globalThis.BroadcastChannel;
    vi.stubGlobal("BroadcastChannel", function (this: unknown, name: string) {
      return createMockBC(name);
    });
  });

  afterEach(() => {
    byName.clear();
    vi.stubGlobal("BroadcastChannel", origBC);
  });

  describe("BroadcastChannel 있음", () => {
    it("createChannel이 TypedBroadcastChannel 인스턴스를 반환한다", () => {
      const ch = createChannel("test-a");
      expect(ch).toBeInstanceOf(TypedBroadcastChannel);
    });

    it("post로 메시지를 보내면 같은 name의 다른 채널 구독자에게 전달된다", () => {
      const ch1 = createChannel<{ n: number }>("test-post");
      const cb = vi.fn();
      ch1.subscribe("ev", cb);

      const ch2 = createChannel<{ n: number }>("test-post");
      ch2.post("ev", { n: 42 });

      expect(cb).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "ev",
          data: { n: 42 },
          id: expect.any(String),
          timestamp: expect.any(Number),
        })
      );
    });

    it("subscribe가 반환한 함수로 구독 해제된다", () => {
      const ch = createChannel("test-unsub");
      const cb = vi.fn();
      const unsub = ch.subscribe("ev", cb);
      unsub();

      const ch2 = createChannel("test-unsub");
      ch2.post("ev", {});
      expect(cb).not.toHaveBeenCalled();
    });

    it("close 후 post는 no-op이며 구독자에게 전달되지 않는다", () => {
      const ch1 = createChannel("test-close");
      const cb = vi.fn();
      ch1.subscribe("ev", cb);
      ch1.close();

      const ch2 = createChannel("test-close");
      ch2.post("ev", { x: 1 });
      expect(cb).not.toHaveBeenCalled();
    });
  });

  describe("BroadcastChannel 없음 + useFallback: true", () => {
    beforeEach(() => {
      vi.stubGlobal("BroadcastChannel", undefined);
    });

    it("createChannel이 StorageChannel 경로로 인스턴스를 반환하고, StorageEvent로 수신한다", () => {
      const ch = createChannel<{ v: string }>("fb", { useFallback: true });
      const cb = vi.fn();
      ch.subscribe("ev", cb);

      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "broadcast_fb",
          newValue: JSON.stringify({
            type: "ev",
            id: "id-1",
            data: { v: "hello" },
            timestamp: 1,
          }),
        })
      );

      expect(cb).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "ev",
          id: "id-1",
          data: { v: "hello" },
          timestamp: 1,
        })
      );
    });

    it("post 시 localStorage.setItem이 호출된다", () => {
      const setItem = vi
        .spyOn(Storage.prototype, "setItem")
        .mockImplementation(() => {});
      const ch = createChannel("fb2", { useFallback: true });
      ch.post("t", { a: 1 });
      expect(setItem).toHaveBeenCalledWith(
        "broadcast_fb2",
        expect.stringContaining('"type":"t"')
      );
      setItem.mockRestore();
    });
  });

  describe("BroadcastChannel 없음 + useFallback 미지정", () => {
    beforeEach(() => {
      vi.stubGlobal("BroadcastChannel", undefined);
    });

    it("createChannel이 'BroadcastChannel is not supported'를 throw한다", () => {
      expect(() => createChannel("no-bc")).toThrow(
        "BroadcastChannel is not supported"
      );
    });
  });
});
