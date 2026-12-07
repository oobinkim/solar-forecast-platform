import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { server } from "@shared-test";

// Node 테스트에서 상대 URL이 실패하므로, api를 fetch로 http://localhost 절대 URL을 쓰도록 스텁
vi.mock("@src/shared", async importOriginal => {
  const mod = await importOriginal<typeof import("@src/shared")>();
  const testApi = {
    get: (path: string) => ({
      json: <T>() => {
        const url = path.startsWith("/")
          ? `http://localhost${path}`
          : `http://localhost/${path}`;
        return fetch(url, { credentials: "include" }).then(r =>
          r.json()
        ) as Promise<T>;
      },
    }),
  };
  return { ...mod, api: testApi };
});

import { getMe } from "@src/entities";

describe("getMe", () => {
  it("MSW GET /api/auth/me 200이면 User를 반환한다", async () => {
    server.use(
      http.get("http://localhost/api/auth/me", () =>
        HttpResponse.json({ id: "1", name: "Test" })
      )
    );
    const user = await getMe();
    expect(user).toEqual({ id: "1", name: "Test" });
  });
});
