/**
 * Naver Maps SDK 폴리곤 객체를 순수 데이터로 변환
 * SDK 객체를 localStorage에 저장하지 않기 위한 직렬화 함수
 *
 * @param paths - Naver Maps 폴리곤 경로 (SDK 객체 포함 가능)
 * @returns 순수 {lat, lng} 객체 배열
 */
export function serializePolygon(
  paths: naver.maps.LatLng[][] | naver.maps.LatLngObjectLiteral[][] | unknown[]
): Array<Array<{ lat: number; lng: number }>> {
  return (paths as unknown[])
    .map(group => {
      // Naver Maps 내부 객체 (_array 속성이 있는 경우)
      if (group && typeof group === "object" && "_array" in group) {
        const naverPolygon = group as {
          _array: Array<{
            _lat?: number;
            _lng?: number;
            lat?: number;
            lng?: number;
          }>;
        };
        return naverPolygon._array.map(point => ({
          lat: point._lat ?? point.lat ?? 0,
          lng: point._lng ?? point.lng ?? 0,
        }));
      }

      // LatLng 인스턴스 배열
      if (Array.isArray(group)) {
        return group.map(point => {
          // LatLng 인스턴스 메서드 호출
          if (point && typeof point === "object" && "lat" in point) {
            const latLngPoint = point as
              | naver.maps.LatLng
              | { lat: number; lng: number };
            // 메서드가 있으면 호출, 없으면 속성 직접 접근
            const lat =
              typeof (latLngPoint as naver.maps.LatLng).lat === "function"
                ? (latLngPoint as naver.maps.LatLng).lat()
                : (latLngPoint as { lat: number }).lat;
            const lng =
              typeof (latLngPoint as naver.maps.LatLng).lng === "function"
                ? (latLngPoint as naver.maps.LatLng).lng()
                : (latLngPoint as { lng: number }).lng;
            return { lat, lng };
          }
          return { lat: 0, lng: 0 };
        });
      }

      return [];
    })
    .filter(group => group.length > 0);
}

/**
 * 순수 데이터를 Naver Maps 형식으로 복원
 *
 * @param persisted - 순수 {lat, lng} 객체 배열
 * @returns Naver Maps LatLngObjectLiteral 형식
 */
export function deserializePolygon(
  persisted: Array<Array<{ lat: number; lng: number }>>
): naver.maps.LatLngObjectLiteral[][] {
  return persisted.map(path =>
    path.map(point => ({
      lat: point.lat,
      lng: point.lng,
    }))
  );
}
