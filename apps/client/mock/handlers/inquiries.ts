import { http, HttpResponse } from "msw";

import type {
  INQUIRY_REQUEST,
  INQUIRY_RESPONSE_LIST,
  INQUIRY_RESPONSE_ITEM,
  RESPONSE,
} from "../type";
import {
  inquiryRequest,
  inquiryResponseList,
  inquiryResponseItem,
} from "../data";

/**
 * Inquiries API handlers
 */
export const inquiriesHandlers = [
  http.get("/api/inquiries", () => {
    return HttpResponse.json<RESPONSE<INQUIRY_RESPONSE_LIST>>({
      status: 200,
      message: null,
      data: inquiryResponseList,
    });
  }),

  http.post("/api/inquiries", async ({ request }) => {
    const newInquiries = (await request.json()) as INQUIRY_REQUEST;
    console.debug("🔶 post /api/inquiries parameters:", {
      ...newInquiries,
    });
    console.debug("🔶 post /api/inquiries wanted request", {
      ...inquiryRequest,
    });
    return HttpResponse.json<RESPONSE<INQUIRY_RESPONSE_ITEM>>({
      status: 201,
      message: null,
      data: inquiryResponseItem,
    });
  }),

  // useEstimateSubmission: POST /api/inquiries/ (CreateInquiryResponse)
  http.post("/api/inquiries/", async () => {
    return HttpResponse.json({
      status: true,
      statusCode: 201,
      message: null,
      data: { inquiry_id: "inq-1", created_at: "2025-01-01T00:00:00.000Z" },
    });
  }),
];
