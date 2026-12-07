/**
 * 마커에 정보창 설정
 */
export function setupInfoWindow(
  marker: naver.maps.Marker,
  map: naver.maps.Map,
  infoWindowContent: string | HTMLElement
): void {
  const infoWindow = new naver.maps.InfoWindow({
    content: infoWindowContent,
    anchorSkew: true,
  });

  naver.maps.Event.addListener(marker, "click", () => {
    if (infoWindow.getMap()) {
      infoWindow.close();
    } else {
      infoWindow.open(map, marker);
    }
  });
}
