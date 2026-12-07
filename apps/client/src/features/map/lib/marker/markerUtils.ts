import type { NaverMarkerConfig } from "../../model";

import { setupInfoWindow } from "../utils";

/**
 * 주소로 마커 생성
 */
function searchAddressAndAddMarker(
  map: naver.maps.Map,
  markerConfig: NaverMarkerConfig
): void {
  if (!markerConfig.address) {
    return;
  }

  naver.maps.Service.geocode(
    { query: markerConfig.address },
    (status, response) => {
      if (status !== naver.maps.Service.Status.OK) {
        console.error("Geocode failed:", status);
        return;
      }

      if (response.v2.meta.totalCount === 0) {
        console.warn("No results found for address:", markerConfig.address);
        return;
      }

      const item = response.v2.addresses[0];
      const point = new naver.maps.LatLng(Number(item.y), Number(item.x));

      const marker = new naver.maps.Marker({
        map,
        position: point,
      });

      if (markerConfig.infoWindow) {
        setupInfoWindow(marker, map, markerConfig.infoWindow.content);
      }

      map.setCenter(point);
    }
  );
}

/**
 * 위치로 마커 생성
 */
function addMarkerAtPosition(
  map: naver.maps.Map,
  markerConfig: NaverMarkerConfig
): naver.maps.Marker | null {
  if (!markerConfig.position) {
    return null;
  }

  const position = markerConfig.position;
  const marker = new naver.maps.Marker({
    map,
    position: new naver.maps.LatLng(position.lat, position.lng),
  });

  if (markerConfig.infoWindow) {
    setupInfoWindow(marker, map, markerConfig.infoWindow.content);
  }

  return marker;
}

/**
 * 마커 설정을 처리하여 마커 생성 (주소 또는 위치)
 */
function createMarker(
  map: naver.maps.Map,
  markerConfig: NaverMarkerConfig
): naver.maps.Marker | null {
  if (markerConfig.position) {
    return addMarkerAtPosition(map, markerConfig);
  }

  if (markerConfig.address) {
    searchAddressAndAddMarker(map, markerConfig);
    return null;
  }

  return null;
}

/**
 * 여러 마커 한 번에 생성
 */
function createMultipleMarkers(
  map: naver.maps.Map,
  markerConfigs: NaverMarkerConfig[]
): naver.maps.Marker[] {
  const markers: naver.maps.Marker[] = [];

  markerConfigs.forEach(config => {
    const marker = addMarkerAtPosition(map, config);
    if (marker) {
      markers.push(marker);
    }
  });

  return markers;
}

/**
 * 모든 마커 제거
 */
function clearMarkers(markers: naver.maps.Marker[]): void {
  markers.forEach(marker => {
    marker.setMap(null);
  });
  markers.length = 0;
}

export {
  searchAddressAndAddMarker,
  addMarkerAtPosition,
  createMarker,
  createMultipleMarkers,
  clearMarkers,
};
