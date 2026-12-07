import { http, HttpResponse } from "msw";

import type { HEALTH_RESPONSE, RESPONSE } from "../type";
import { healthResponse } from "../data";

/**
 * Health API handlers
 */
export const healthHandlers = [
  http.get("/api/health", () => {
    return HttpResponse.json<RESPONSE<HEALTH_RESPONSE>>({
      status: 200,
      message: null,
      data: healthResponse,
    });
  }),
];
