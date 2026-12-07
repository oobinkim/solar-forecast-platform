// 네이버 지도 Geocoding 응답 타입
interface GeocodeResponse {
  v2: {
    meta: {
      totalCount: number;
    };
    addresses: Array<{
      x: string;
      y: string;
      roadAddress?: string;
      jibunAddress?: string;
    }>;
  };
}

// 네이버 지도 Geocoding API로 좌표 가져오기
async function getCoordinatesForAddress(
  address: string
): Promise<{ lat: number; lng: number } | null> {
  try {
    // 네이버 지도 API가 로드되었는지 확인
    if (!window.naver || !window.naver.maps) {
      console.warn("Naver Maps API not loaded");
      return null;
    }
    if (
      !address ||
      typeof address !== "string" ||
      address.trim().length === 0
    ) {
      console.warn("Empty address provided");
      console.log(address); // undefined가 찍히는지 확인
      return null;
    }

    // 네이버 지도 Geocoding 서비스 사용
    return new Promise(resolve => {
      window.naver.maps.Service.geocode(
        {
          query: address.trim(),
        },
        (status, response: unknown) => {
          const res = response as GeocodeResponse; // 타입 단언

          if (status === window.naver.maps.Service.Status.ERROR) {
            console.error("Geocoding error:", res);
            resolve(null);
            return;
          }

          if (res.v2.meta.totalCount === 0) {
            console.warn("No results found for address:", address);
            resolve(null);
            return;
          }

          const item = res.v2.addresses[0];
          const coords = {
            lat: parseFloat(item.y),
            lng: parseFloat(item.x),
          };

          resolve(coords);
        }
      );
    });
  } catch (error) {
    console.error("Failed to get coordinates:", error);
    return null;
  }
}

export { getCoordinatesForAddress };
