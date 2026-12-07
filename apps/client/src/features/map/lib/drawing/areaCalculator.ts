import type { NaverMarkerConfig } from "../../model";

import { setupInfoWindow } from "../utils";

/**
 * 면적 표시 오버레이 생성
 */
function createAreaOverlay(
  position: naver.maps.LatLng,
  area: number,
  map?: naver.maps.Map
): naver.maps.Marker {
  const marker = new naver.maps.Marker({
    position,
    icon: {
      content: `<div style="padding:5px;background:#fff;border:1px solid #00a0e9;border-radius:4px;font-size:12px;white-space:nowrap;">면적: <strong>${area.toLocaleString()}</strong> m²</div>`,
      anchor: new naver.maps.Point(0, 0),
    },
  });

  if (map) {
    marker.setMap(map);
  }

  return marker;
}

/**
 * 주소로 마커 생성
 */
function createMarkerFromAddress(
  map: naver.maps.Map,
  address: string,
  infoWindowContent?: string | HTMLElement
): Promise<naver.maps.Marker> {
  return new Promise((resolve, reject) => {
    naver.maps.Service.geocode({ query: address }, (status, response) => {
      if (status !== naver.maps.Service.Status.OK) {
        reject(new Error(`Geocode failed: ${status}`));
        return;
      }

      if (response.v2.meta.totalCount === 0) {
        reject(new Error(`No results found for address: ${address}`));
        return;
      }

      const item = response.v2.addresses[0];
      const point = new naver.maps.LatLng(Number(item.y), Number(item.x));

      const marker = new naver.maps.Marker({
        map,
        position: point,
      });

      if (infoWindowContent) {
        setupInfoWindow(marker, map, infoWindowContent);
      }

      map.setCenter(point);
      resolve(marker);
    });
  });
}

/**
 * 위치로 마커 생성
 */
function createMarkerAtPosition(
  map: naver.maps.Map,
  position: naver.maps.LatLngObjectLiteral,
  infoWindowContent?: string | HTMLElement
): naver.maps.Marker {
  const marker = new naver.maps.Marker({
    map,
    position: new naver.maps.LatLng(position.lat, position.lng),
  });

  if (infoWindowContent) {
    setupInfoWindow(marker, map, infoWindowContent);
  }

  return marker;
}

/**
 * 마커 설정을 처리하여 마커 생성
 */
async function handleMarkerConfig(
  map: naver.maps.Map,
  markerConfig: NaverMarkerConfig
): Promise<naver.maps.Marker | void> {
  if (markerConfig.position) {
    return createMarkerAtPosition(
      map,
      markerConfig.position,
      markerConfig.infoWindow?.content
    );
  }

  if (markerConfig.address) {
    try {
      return await createMarkerFromAddress(
        map,
        markerConfig.address,
        markerConfig.infoWindow?.content
      );
    } catch (error) {
      console.error("Error creating marker from address:", error);
    }
  }
}

export {
  createAreaOverlay,
  createMarkerFromAddress,
  createMarkerAtPosition,
  handleMarkerConfig,
};
