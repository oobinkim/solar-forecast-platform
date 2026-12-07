import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import { useRefetchMe } from "@src/entities";
import { authQueryOptions } from "@src/entities";

vi.mock("@src/entities/auth/api", () => ({
  getMe: vi.fn().mockResolvedValue({ id: "1", name: "Test" }),
}));

function TestComponent() {
  const refetchMe = useRefetchMe();
  return (
    <button type="button" onClick={() => refetchMe()}>
      refetch
    </button>
  );
}

describe("useRefetchMe", () => {
  it("반환된 함수 호출 시 invalidateQueries가 auth queryKey로 호출된다", async () => {
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    render(
      <QueryClientProvider client={queryClient}>
        <TestComponent />
      </QueryClientProvider>
    );

    await userEvent.click(screen.getByRole("button", { name: "refetch" }));

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: authQueryOptions.queryKey,
    });
  });
});
