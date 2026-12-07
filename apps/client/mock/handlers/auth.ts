import { http, HttpResponse } from "msw";

/**
 * Auth API handlers
 */
export const authHandlers = [
  http.get("/api/auth/me", () => {
    return HttpResponse.json({ id: "1", name: "Test" });
  }),
];
