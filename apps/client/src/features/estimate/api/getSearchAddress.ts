import { api } from "@src/shared";

import type { AddressSearchResponse } from "../model";
import { fetchCoordinates } from "../lib";

const MIN_SEARCH_LENGTH = 2;

/**
 * 주소 검색 API를 호출하고 결과를 포맷팅합니다.
 */
export async function getSearchAddress(searchQuery: string) {
  if (searchQuery.trim().length < MIN_SEARCH_LENGTH) {
    return [];
  }

  try {
    const response = await api
      .get("/api/address-search", {
        searchParams: { keyword: searchQuery },
        headers: {}, // Override default headers to remove x-client-platform
      })
      .json<AddressSearchResponse>();

    // 먼저 모든 아이템에 좌표를 비동기적으로 가져옴
    const itemsWithCoords = await Promise.all(
      response.data.results.map(async item => {
        const coords = await fetchCoordinates(item);
        return { item, coords };
      })
    );

    // 좌표가 있는 아이템만 필터링하고 포맷팅
    const formattedResults = itemsWithCoords
      .filter(({ coords }) => coords !== null)
      .map(({ item, coords }, index) => {
        const displayName = item.roadAddr || item.road_address || item.address1;
        const displayAddress =
          item.roadAddr ||
          item.road_address ||
          item.jibunAddr ||
          item.jibun_address ||
          item.address1;
        const displayZipCode = item.zipNo || item.zip_code;
        return {
          id: `result-${index}`,
          name: displayName,
          address: displayAddress,
          zipCode: displayZipCode,
          lat: coords!.lat,
          lng: coords!.lng,
        };
      });

    return formattedResults;
  } catch (error) {
    console.error("Search failed:", error);
    return [];
  }
}
