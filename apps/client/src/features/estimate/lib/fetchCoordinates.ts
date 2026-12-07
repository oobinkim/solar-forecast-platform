import type { AddressResult } from "../model";

import { getCoordinatesForAddress } from "./getCoordinatesForAddress";

/**
 * 주소로 좌표를 가져오는 유틸리티 함수
 * 여러 주소 형식을 시도하여 좌표를 찾음
 */
export async function fetchCoordinates(
  item: AddressResult
): Promise<{ lat: number; lng: number } | null> {
  const roadAddress = item.roadAddr || item.road_address;
  const jibunAddress = item.jibunAddr || item.jibun_address;
  const addressName = item.address1 || roadAddress;
  // 1. 도로명 주소만 먼저 시도
  let coords = null;
  if (roadAddress) {
    coords = await getCoordinatesForAddress(roadAddress);
  }

  // 2. 실패하면 전체 주소로 시도
  if (!coords) {
    const fullAddress = `${roadAddress || ""} ${addressName || ""}`.trim();
    if (fullAddress) {
      coords = await getCoordinatesForAddress(fullAddress);
    }
  }

  // 3. 그래도 실패하면 지번 주소로 시도
  if (!coords && jibunAddress) {
    coords = await getCoordinatesForAddress(jibunAddress);
  }

  return coords;
}
