import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

describe("ky api", () => {
  let origNavigator: typeof globalThis.navigator;

  beforeAll(() => {
    origNavigator = globalThis.navigator;
  });

  afterEach(() => {
    vi.stubGlobal("navigator", origNavigator);
    vi.resetModules();
  });

  async function getXClientPlatform(): Promise<string> {
    const { api } = await import("@src/shared");
    let captured: Record<string, string> = {};
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const req =
        input instanceof Request ? input : new Request(input as string, init);
      captured = Object.fromEntries(req.headers.entries());
      return new Response("{}", { status: 200 });
    });
    try {
      await api.get("http://_/");
      return captured["x-client-platform"] ?? "";
    } finally {
      vi.restoreAllMocks();
    }
  }

  it("navigator가 없으면 X-Client-Platform은 web이다", async () => {
    vi.stubGlobal("navigator", undefined);
    vi.resetModules();
    expect(await getXClientPlatform()).toBe("web");
  });

  it("navigator.product가 ReactNative이면 X-Client-Platform은 app이다", async () => {
    vi.stubGlobal("navigator", {
      product: "ReactNative",
      userAgent: "ReactNative",
    });
    vi.resetModules();
    expect(await getXClientPlatform()).toBe("app");
  });

  it("navigator.product가 web 등이면 X-Client-Platform은 web이다", async () => {
    vi.stubGlobal("navigator", { product: "Gecko", userAgent: "Mozilla/5.0" });
    vi.resetModules();
    expect(await getXClientPlatform()).toBe("web");
  });
});
