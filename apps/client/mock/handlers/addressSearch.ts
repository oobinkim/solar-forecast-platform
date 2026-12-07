import { http, HttpResponse } from "msw";

/**
 * GET /api/address-search
 * 주소 검색 API (getSearchAddress)
 */
export const addressSearchHandlers = [
  http.get("/api/address-search", ({ request }) => {
    const url = new URL(request.url);
    const keyword = url.searchParams.get("keyword") ?? "";
    const results =
      keyword.length >= 2
        ? [
            {
              zip_code: "14345",
              road_address: "경기도 광명시 양지로 21",
              jibun_address: "경기 광명시 일직동 123-1",
              address1: "경기도 광명시 양지로 21 (일직동)",
            },
            {
              zip_code: "06236",
              road_address: "서울특별시 강남구 테헤란로 123",
              jibun_address: "서울 강남구 역삼동 456",
              address1: "서울특별시 강남구 테헤란로 123 (역삼동)",
            },
          ]
        : [];
    return HttpResponse.json({
      status: true,
      statusCode: 200,
      message: null,
      data: {
        results,
        pagination: { page: 1, size: 10, total_count: results.length },
      },
    });
  }),
];
