import type { PanelLayoutResult, PanelPosition } from "@src/shared";

interface PanelConfig {
  readonly widthMm: number;
  readonly heightMm: number;
  readonly gapMm?: number;
  readonly rowGapMm?: number;
  readonly layoutAngleDeg?: number; // null/undefined = 자동(긴 변 기준), 0~180 = 수동 지정(0=정남향)
  readonly boundarySetbackM?: number;       // 경계 이격거리 (기본 0.15m)
  readonly modulePaddingMm?: number;        // 모듈 크기 마진 (기본 0mm)
  readonly maintenanceRowInterval?: number; // 유지보수 통로 (기본 0 = 없음)
}

enum LODLevel {
  HIGH = 3,
  MEDIUM = 2,
  LOW = 1,
}

interface AggregatedPanel {
  readonly bounds: naver.maps.LatLng[];
  readonly panelCount: number;
  readonly rowId?: number;
}

interface LODPanelData {
  readonly level: LODLevel;
  readonly individualPanels?: PanelPosition[];
  readonly rowPanels?: AggregatedPanel[];
  readonly fullPanels?: AggregatedPanel[];
}

interface NaverMapProps {
  readonly center: naver.maps.LatLngObjectLiteral;
  readonly zoom?: number;
  readonly width?: string;
  readonly height?: string;
  readonly marker?: NaverMarkerConfig;
  readonly controls?: naver.maps.MapOptions;
  readonly onMapReady?: (map: naver.maps.Map) => void;
  readonly enablePanelLayout?: boolean;
  readonly enableLODRenderer?: boolean;
  readonly lodColor?: {
    readonly stroke: string;
    readonly fill: string;
  };
  readonly panelConfig?: PanelConfig;
  readonly disablePan?: boolean;
  readonly disableScrollZoom?: boolean;
  readonly polygons?: naver.maps.LatLngObjectLiteral[][][];
  readonly onPanelLayoutCalculated?: (
    totalPanels: number,
    layoutResult: PanelLayoutResult
  ) => void;
  readonly initialMapType?: "normal" | "satellite";
  readonly autoFitBounds?: boolean;
}

interface NaverMarkerConfig {
  readonly address?: string;
  readonly position?: naver.maps.LatLngObjectLiteral;
  readonly infoWindow?: naver.maps.InfoWindowOptions;
}

interface NaverDrawingConfig {
  readonly enabled?: boolean;
  readonly modes?: naver.maps.drawing.DrawingMode[];
  readonly position?: naver.maps.Position;
  readonly style?: naver.maps.drawing.DrawingStyle;
  readonly polygonOptions?: naver.maps.PolygonOptions;
  readonly polylineOptions?: naver.maps.PolylineOptions;
  readonly rectangleOptions?: naver.maps.RectangleOptions;
  readonly ellipseOptions?: naver.maps.EllipseOptions;
}

interface PolygonAreaResult {
  readonly polygon: naver.maps.Polygon;
  readonly area: number;
  readonly coordinates: naver.maps.LatLngLiteral[];
}

interface AreaCalculatorCallbacks {
  readonly onPolygonDrawn?: (result: PolygonAreaResult) => void;
  readonly onStateChanged?: (canUndo: boolean, canRedo: boolean) => void;
}

interface AreaCalculatorControls {
  readonly undo: () => void;
  readonly redo: () => void;
  readonly clear: () => void;
  readonly getPolygons: () => PolygonAreaResult[];
}

export type {
  PanelConfig,
  PanelLayoutResult,
  PanelPosition,
  LODLevel,
  AggregatedPanel,
  LODPanelData,
  NaverMapProps,
  NaverMarkerConfig,
  NaverDrawingConfig,
  PolygonAreaResult,
  AreaCalculatorCallbacks,
  AreaCalculatorControls,
};
