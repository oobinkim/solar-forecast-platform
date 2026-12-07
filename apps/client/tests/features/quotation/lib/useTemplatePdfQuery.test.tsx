import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const mockFetch = vi.fn();

import { useTemplatePdfQuery } from "@src/features";

function TestComponent() {
  const { data, isPending } = useTemplatePdfQuery();
  return (
    <div>
      <span data-testid="pending">{String(isPending)}</span>
      <span data-testid="data">
        {data === null ? "null" : data ? "buf" : "undefined"}
      </span>
    </div>
  );
}

function withClient(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={client}>{ui}</QueryClientProvider>;
}

describe("useTemplatePdfQuery", () => {
  let originalFetch: typeof globalThis.fetch;

  beforeAll(() => {
    originalFetch = globalThis.fetch;
    globalThis.fetch = mockFetch as typeof fetch;
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
  });

  it("res.ok가 false이면 data는 null", async () => {
    mockFetch.mockResolvedValue({ ok: false });
    render(withClient(<TestComponent />));
    await waitFor(() => {
      expect(screen.getByTestId("pending")).toHaveTextContent("false");
    });
    expect(screen.getByTestId("data")).toHaveTextContent("null");
  });

  it("res.ok가 true이고 arrayBuffer가 비어 있으면 data는 null", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
    });
    render(withClient(<TestComponent />));
    await waitFor(() => {
      expect(screen.getByTestId("pending")).toHaveTextContent("false");
    });
    expect(screen.getByTestId("data")).toHaveTextContent("null");
  });

  it("res.ok가 true이고 arrayBuffer가 유효하면 data에 buffer", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      arrayBuffer: () => Promise.resolve(new ArrayBuffer(64)),
    });
    render(withClient(<TestComponent />));
    await waitFor(() => {
      expect(screen.getByTestId("pending")).toHaveTextContent("false");
    });
    expect(screen.getByTestId("data")).toHaveTextContent("buf");
  });
});
