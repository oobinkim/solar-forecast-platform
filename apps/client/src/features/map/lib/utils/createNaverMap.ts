import type { NaverMarkerConfig } from "../../model";

import { addMarkerAtPosition, searchAddressAndAddMarker } from "../marker";

interface CreateNaverMapParams {
  node: HTMLDivElement;
  center: naver.maps.LatLngObjectLiteral;
  zoom: number;
  controls?: naver.maps.MapOptions;
  disablePan?: boolean;
  disableScrollZoom?: boolean;
  marker?: NaverMarkerConfig;
  onMapReady?: (map: naver.maps.Map) => void;
  initialMapType?: "normal" | "satellite";
}

export function createNaverMap({
  node,
  center,
  zoom,
  controls,
  disablePan = false,
  disableScrollZoom = false,
  marker,
  onMapReady,
  initialMapType = "normal",
}: CreateNaverMapParams): naver.maps.Map {
  const mapTypeId =
    initialMapType === "satellite"
      ? naver.maps.MapTypeId.SATELLITE
      : naver.maps.MapTypeId.NORMAL;

  const mapOptions: naver.maps.MapOptions = {
    center: new naver.maps.LatLng(center.lat, center.lng),
    zoom,
    mapTypeId,
    ...controls,
    draggable: !disablePan,
    scrollWheel: !disableScrollZoom,
    pinchZoom: !disableScrollZoom,
    mapDataControl: false,
    zoomControl: false,
    mapTypeControl: false,
  };

  const createdMap = new naver.maps.Map(node, mapOptions);

  naver.maps.Event.once(createdMap, "init", () => {
    if (marker?.address) {
      searchAddressAndAddMarker(createdMap, marker);
    } else if (marker?.position) {
      addMarkerAtPosition(createdMap, marker);
    }

    onMapReady?.(createdMap);
  });

  return createdMap;
}
