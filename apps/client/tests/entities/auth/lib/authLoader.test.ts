import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import { authLoader, authDataLoader } from "@src/entities";
import { authQueryOptions } from "@src/entities";

vi.mock("@src/entities/auth/api", () => ({
  getMe: vi.fn().mockResolvedValue({ id: "1", name: "Test" }),
}));

describe("authLoader", () => {
  it("getQueryData가 있으면 prefetchQuery를 호출하지 않는다", async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(authQueryOptions.queryKey, {
      id: "1",
      name: "Test",
    });
    const prefetch = vi.spyOn(queryClient, "prefetchQuery");
    const loader = authLoader(queryClient);
    await loader();
    expect(prefetch).not.toHaveBeenCalled();
  });

  it("getQueryData가 없으면 prefetchQuery를 호출한다", async () => {
    const queryClient = new QueryClient();
    const prefetch = vi.spyOn(queryClient, "prefetchQuery");
    const loader = authLoader(queryClient);
    await loader();
    expect(prefetch).toHaveBeenCalledWith(authQueryOptions);
  });
});

describe("authDataLoader", () => {
  it("ensureQueryData를 호출한다", async () => {
    const queryClient = new QueryClient();
    const ensure = vi.spyOn(queryClient, "ensureQueryData");
    const loader = authDataLoader(queryClient);
    await loader();
    expect(ensure).toHaveBeenCalledWith(authQueryOptions);
  });
});
