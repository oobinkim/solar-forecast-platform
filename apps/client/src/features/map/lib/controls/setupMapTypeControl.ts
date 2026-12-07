interface MapTypeControlConfig {
  readonly onMapTypeChanged?: (mapTypeId: naver.maps.MapTypeId) => void;
}

interface MapTypeControls {
  readonly changeMapType: (mapTypeId: naver.maps.MapTypeId) => void;
  readonly getCurrentMapType: () => string;
}

/**
 * @param map - Naver Maps 인스턴스
 * @param config - 지도 유형 제어 설정
 * @returns 지도 유형 제어 함수들
 */
function setupMapTypeControl(
  map: naver.maps.Map,
  config?: MapTypeControlConfig
): MapTypeControls {
  const changeMapType = (mapTypeId: naver.maps.MapTypeId): void => {
    const currentMapType = map.getMapTypeId();

    if (currentMapType !== mapTypeId) {
      map.setMapTypeId(mapTypeId);
      config?.onMapTypeChanged?.(mapTypeId);
    }
  };

  const getCurrentMapType = (): string => {
    return map.getMapTypeId();
  };

  return {
    changeMapType,
    getCurrentMapType,
  };
}

export { setupMapTypeControl };
export type { MapTypeControlConfig, MapTypeControls };
