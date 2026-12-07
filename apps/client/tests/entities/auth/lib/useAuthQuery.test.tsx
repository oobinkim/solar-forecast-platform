import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { server } from "@shared-test";

vi.mock("@src/shared", async importOriginal => {
  const mod = await importOriginal<typeof import("@src/shared")>();

  const testApi = {
    get: (path: string) => ({
      json: <T,>() => {
        const url = path.startsWith("/")
          ? `http://localhost${path}`
          : `http://localhost/${path}`;

        return fetch(url, { credentials: "include" }).then(r => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.json();
        }) as Promise<T>;
      },
    }),
  };

  return { ...mod, api: testApi };
});

import { useAuthQuery } from "@src/entities";

function Test() {
  const r = useAuthQuery();
  return (
    <div>
      {r.isLoading && "loading"}
      {r.data && `data:${JSON.stringify(r.data)}`}
      {r.isError && "error"}
    </div>
  );
}

describe("useAuthQuery", () => {
  it("MSW 200이면 data에 User가 담긴다", async () => {
    server.use(
      http.get("http://localhost/api/auth/me", () =>
        HttpResponse.json({ id: "1", name: "Test" })
      )
    );

    const q = new QueryClient();

    render(
      <QueryClientProvider client={q}>
        <Test />
      </QueryClientProvider>
    );

    await waitFor(() =>
      expect(screen.queryByText("loading")).not.toBeInTheDocument()
    );

    expect(screen.getByText(/data:/)).toHaveTextContent("1");
    expect(screen.getByText(/data:/)).toHaveTextContent("Test");
  });

  it("MSW 500이면 isError이다", async () => {
    server.use(
      http.get("http://localhost/api/auth/me", () =>
        HttpResponse.json({}, { status: 500 })
      )
    );

    const q = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={q}>
        <Test />
      </QueryClientProvider>
    );

    await waitFor(() => expect(screen.getByText("error")).toBeInTheDocument());
  });
});
