/** 지도 위 개별 패널 위치 (naver.maps 전역 사용) */
export interface PanelPosition {
  readonly center: naver.maps.LatLng;
  readonly corners: naver.maps.LatLng[];
  readonly rowId: number;
  readonly colId: number;
  readonly angle: number;
  readonly polygonIndex?: number;
}

/** 패널 배치 계산 결과 (맵·견적·위젯 공용) */
export interface PanelLayoutResult {
  readonly panels: PanelPosition[];
  readonly totalPanels: number;
  readonly rows: number;
  readonly columns: number;
  readonly orientation: number;
  readonly rowDetails: Array<{ rowId: number; panelCount: number }>;
  readonly originalPolygons?: naver.maps.LatLng[][][];
}
