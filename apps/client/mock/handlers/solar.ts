import { http, HttpResponse } from "msw";

import type {
  RESPONSE,
  SOLAR_ESTIMATE_REQUEST,
  SOLAR_ESTIMATE_RESPONSE,
} from "../type";
import { solarEstimateRequest, solarEstimateResponse } from "../data";

/**
 * Solar API handlers
 */
export const solarHandlers = [
  /** 태양광 발전량 계산 */
  http.post("/api/solar/estimate", async ({ request }) => {
    const newSolarEstimate = (await request.json()) as SOLAR_ESTIMATE_REQUEST;
    console.debug("🔶 post /api/solar/estimate parameters:", {
      ...newSolarEstimate,
    });
    console.debug("🔶 post /api/solar/estimate wanted request", {
      ...solarEstimateRequest,
    });
    return HttpResponse.json<RESPONSE<SOLAR_ESTIMATE_RESPONSE>>({
      status: 201,
      message: null,
      data: solarEstimateResponse,
    });
  }),
];
