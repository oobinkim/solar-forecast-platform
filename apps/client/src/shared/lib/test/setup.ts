import "@testing-library/jest-dom";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeAll, afterAll, vi } from "vitest";

import { server } from "./server";

// crypto.randomUUID: jsdom에 없을 때만 스텁 (broadcastChannel 등)
beforeAll(() => {
  if (typeof globalThis.crypto?.randomUUID !== "function") {
    const orig = globalThis.crypto ?? {};
    vi.stubGlobal("crypto", { ...orig, randomUUID: () => "fixed-uuid" });
  }
});

// ResizeObserver: design-system 등에서 사용, jsdom에 없으면 스텁
beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    vi.stubGlobal(
      "ResizeObserver",
      class ResizeObserver {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
  }
});

// MSW 서버 설정
beforeAll(() => {
  server.listen({ onUnhandledRequest: "error" });
});

afterEach(() => {
  // 각 테스트 후 핸들러 리셋
  server.resetHandlers();
  // React Testing Library cleanup
  cleanup();
});

afterAll(() => {
  server.close();
});
