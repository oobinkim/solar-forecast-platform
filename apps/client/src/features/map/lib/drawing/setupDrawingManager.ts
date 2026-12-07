import type {
  NaverDrawingConfig,
  PanelConfig,
  PanelLayoutResult,
  PanelPosition,
} from "../../model";

import { calculatePanelLayout } from "../panel";
import {
  getShapeCenter,
  getShapeArea,
  getPolygonCoords,
  createHistoryManager,
} from "../utils";

// import { createAreaOverlay } from ".";

type DrawingShape =
  | naver.maps.Polygon
  | naver.maps.Rectangle
  | naver.maps.Ellipse
  | naver.maps.Polyline;

export interface ShapeWithOverlay {
  shape: naver.maps.drawing.DrawingOverlay;
  areaOverlay?: naver.maps.Marker;
  panelCount?: number;
  panelPolygons?: naver.maps.Polygon[];
  layoutAngleDeg?: number | null;
}

export interface DrawingManagerControls {
  readonly manager: naver.maps.drawing.DrawingManager;
  readonly undo: () => void;
  readonly redo: () => void;
  readonly clear: () => void;
  readonly getShapes: () => ShapeWithOverlay[];
  readonly calculatePanels: (panelConfig: PanelConfig) => void;
  readonly clearPanels: () => void;
  readonly setShapeAngle: (index: number, angle: number | null) => void;
  readonly removeShape: (index: number) => void;
}

interface DrawingManagerCallbacks {
  readonly onShapeAdded?: (
    shape: naver.maps.drawing.DrawingOverlay,
    area?: number
  ) => void;
  readonly onStateChanged?: (canUndo: boolean, canRedo: boolean) => void;
  readonly onPanelsCalculated?: (
    totalPanels: number,
    layoutResult: PanelLayoutResult
  ) => void;
  readonly getPanelConfig?: () => PanelConfig | undefined;
  readonly onShapeSelected?: (index: number, angle: number | null) => void;
  readonly onShapesChanged?: (angles: (number | null)[]) => void;
}

interface DrawingManagerExtendedConfig extends NaverDrawingConfig {
  readonly showArea?: boolean;
  readonly panelConfig?: PanelConfig;
  readonly autoPanelLayout?: boolean;
  readonly enableUndoRedo?: boolean;
  readonly disableRightClick?: boolean;
}

/**
 * 통합된 DrawingManager 설정 함수
 */
function setupDrawingManager(
  map: naver.maps.Map,
  config: DrawingManagerExtendedConfig,
  callbacks?: DrawingManagerCallbacks
): DrawingManagerControls {
  const shapes: ShapeWithOverlay[] = [];
  let selectedIndex: number | null = null;
  let currentDrawingMode: naver.maps.drawing.DrawingMode | null = null;
  const autoPanelLayout = config.autoPanelLayout === true;
  const initialPanelConfig = config.panelConfig ?? {
    widthMm: 1000,
    heightMm: 2000,
    gapMm: 10,
    rowGapMm: 1200,
  };

  // 기본 DrawingManager 옵션
  const drawingManagerOptions: naver.maps.drawing.DrawingOptions = {
    drawingControl: [], // 컨트롤 숨기기
    polygonOptions: {
      clickable: false,
      fillColor: config.polygonOptions?.fillColor ?? "#00a0e9",
      fillOpacity: config.polygonOptions?.fillOpacity ?? 0.3,
      strokeColor: config.polygonOptions?.strokeColor ?? "#00a0e9",
      strokeWeight: config.polygonOptions?.strokeWeight ?? 3,
      strokeOpacity: config.polygonOptions?.strokeOpacity ?? 1,
    },
  };

  // 필요한 경우 다른 도형 옵션 추가
  if (config.modes?.includes(naver.maps.drawing.DrawingMode.POLYLINE)) {
    drawingManagerOptions.polylineOptions = {
      strokeColor: config.polylineOptions?.strokeColor ?? "#00a0e9",
      strokeWeight: config.polylineOptions?.strokeWeight ?? 3,
      strokeOpacity: config.polylineOptions?.strokeOpacity ?? 1,
    };
  }

  if (config.modes?.includes(naver.maps.drawing.DrawingMode.RECTANGLE)) {
    drawingManagerOptions.rectangleOptions = {
      fillColor: config.rectangleOptions?.fillColor ?? "#00a0e9",
      fillOpacity: config.rectangleOptions?.fillOpacity ?? 0.3,
      strokeColor: config.rectangleOptions?.strokeColor ?? "#00a0e9",
      strokeWeight: config.rectangleOptions?.strokeWeight ?? 3,
    };
  }

  if (config.modes?.includes(naver.maps.drawing.DrawingMode.ELLIPSE)) {
    drawingManagerOptions.ellipseOptions = {
      fillColor: config.ellipseOptions?.fillColor ?? "#00a0e9",
      fillOpacity: config.ellipseOptions?.fillOpacity ?? 0.3,
      strokeColor: config.ellipseOptions?.strokeColor ?? "#00a0e9",
      strokeWeight: config.ellipseOptions?.strokeWeight ?? 3,
    };
  }

  const drawingManager = new naver.maps.drawing.DrawingManager(
    drawingManagerOptions
  );
  drawingManager.setMap(map);

  // 지도 클릭 → point-in-polygon으로 선택된 shape 판별
  // polygonOptions.clickable: false이므로 클릭이 지도로 통과됨
  naver.maps.Event.addListener(map, "click", (e: naver.maps.PointerEvent) => {
    if (currentDrawingMode !== null) return;
    if (shapes.length === 0) return;

    const clickedPoint = new naver.maps.LatLng(e.coord.y, e.coord.x);
    let clickedShapeIndex: number | null = null;

    // 역순 탐색: 나중에 그린 폴리곤이 위에 있으므로 우선순위 높음
    for (let i = shapes.length - 1; i >= 0; i--) {
      const item = shapes[i];
      const coords = getPolygonCoords(item.shape);
      if (!coords || coords.length < 3) continue;

      if (isPointInPolygon(clickedPoint, coords)) {
        clickedShapeIndex = i;
        break;
      }
    }

    if (clickedShapeIndex !== null) {
      // 이전 선택 해제
      if (selectedIndex !== null && shapes[selectedIndex]) {
        removeHighlight(shapes[selectedIndex].shape);
      }
      // 새 선택 적용
      selectedIndex = clickedShapeIndex;
      applyHighlight(shapes[clickedShapeIndex].shape);
      const selected = shapes[clickedShapeIndex];
      callbacks?.onShapeSelected?.(
        clickedShapeIndex,
        selected.layoutAngleDeg ?? null
      );
    }
  });

  const mapDiv = map.getElement();

  // 우클릭 삭제 차단 옵션
  if (config.disableRightClick) {
    mapDiv.addEventListener(
      "contextmenu",
      (e: MouseEvent) => {
        const target = e.target as HTMLElement;
        if (target.tagName === "path" || target.closest("svg")) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
        }
      },
      true
    );
  }

  // 드로잉 모드 변경 이벤트
  naver.maps.Event.addListener(
    drawingManager,
    "drawing_changed",
    (mode: naver.maps.drawing.DrawingMode | null) => {
      currentDrawingMode = mode;
      if (mode === null) {
        mapDiv.style.cursor = "";
      } else {
        mapDiv.style.cursor = "crosshair";
      }
    }
  );

  // 하이라이트 스타일 적용 (instanceof 대신 duck-typing 사용)
  function applyHighlight(overlay: naver.maps.drawing.DrawingOverlay): void {
    const poly = overlay as unknown as { setOptions: (opts: object) => void };
    try {
      poly.setOptions({ strokeColor: "#FF6B00", strokeWeight: 4 });
    } catch {
      // setOptions가 없는 경우 무시
    }
  }

  // 기본 스타일 복원
  function removeHighlight(overlay: naver.maps.drawing.DrawingOverlay): void {
    const poly = overlay as unknown as { setOptions: (opts: object) => void };
    try {
      poly.setOptions({
        strokeColor: config.polygonOptions?.strokeColor ?? "#00a0e9",
        strokeWeight: config.polygonOptions?.strokeWeight ?? 3,
      });
    } catch {
      // setOptions가 없는 경우 무시
    }
  }

  // 점이 폴리곤 링 안에 있는지 ray-casting으로 판별
  function isPointInPolygon(
    point: naver.maps.LatLng,
    ring: naver.maps.LatLng[]
  ): boolean {
    const px = point.x;
    const py = point.y;
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i].x;
      const yi = ring[i].y;
      const xj = ring[j].x;
      const yj = ring[j].y;
      const intersect =
        yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  // 폴리곤 클릭 비활성화 함수
  function disablePolygonClickable(overlay: unknown): void {
    if (overlay instanceof naver.maps.Polygon) {
      overlay.setClickable(false);
    }
  }

  function disableAllPolygonClickable(): void {
    for (const item of shapes) {
      disablePolygonClickable(item.shape);
    }

    const manager = drawingManager as unknown as {
      getOverlays?: () => unknown;
      getDrawings?: () => unknown;
    };
    const overlaysRaw = manager.getOverlays?.() ?? manager.getDrawings?.();
    if (Array.isArray(overlaysRaw)) {
      for (const overlay of overlaysRaw) {
        disablePolygonClickable(overlay);
      }
    }
  }

  disableAllPolygonClickable();

  // 히스토리 관리자 설정 (undo/redo 기능)
  const historyManager = config.enableUndoRedo
    ? createHistoryManager<ShapeWithOverlay>(
        item => removeItem(item),
        item => restoreItem(item),
        {
          onStateChanged: callbacks?.onStateChanged,
        }
      )
    : null;

  // 아이템 제거/복원 함수
  function removeItem(item: ShapeWithOverlay) {
    const shape = item.shape as unknown as DrawingShape;
    shape.setMap(null);
    item.areaOverlay?.setMap(null);
    item.panelPolygons?.forEach(p => p.setMap(null));
  }

  function restoreItem(item: ShapeWithOverlay) {
    const shape = item.shape as unknown as DrawingShape;
    shape.setMap(map);
    item.areaOverlay?.setMap(map);
    item.panelPolygons?.forEach(p => p.setMap(map));
  }

  // 도형 추가 이벤트
  naver.maps.Event.addListener(
    drawingManager,
    "drawing_added",
    (overlay: naver.maps.drawing.DrawingOverlay) => {
      const item: ShapeWithOverlay = { shape: overlay };

      // 면적 표시
      if (config.showArea !== false) {
        const center = getShapeCenter(overlay);
        const area = getShapeArea(overlay);
        if (center && area !== null) {
          // const areaOverlay = createAreaOverlay(center, Math.round(area), map);
          // item.areaOverlay = areaOverlay;
          item.areaOverlay = undefined;
        }
      }

      shapes.push(item);

      const area = getShapeArea(overlay);
      callbacks?.onShapeAdded?.(
        overlay,
        area !== null ? Math.round(area) : undefined
      );

      mapDiv.style.cursor = "";

      // 자동 패널 레이아웃
      if (autoPanelLayout) {
        const latestConfig =
          callbacks?.getPanelConfig?.() ?? initialPanelConfig;
        if (latestConfig) {
          calculatePanelsForAllShapes(latestConfig);
        }
      }

      // 히스토리에 상태 저장
      if (historyManager) {
        historyManager.saveState([...shapes]);
      }

      callbacks?.onShapesChanged?.(shapes.map(s => s.layoutAngleDeg ?? null));
    }
  );

  // 도형 제거 이벤트
  naver.maps.Event.addListener(
    drawingManager,
    "drawing_removed",
    (overlay: naver.maps.drawing.DrawingOverlay) => {
      const index = shapes.findIndex(item => item.shape === overlay);
      if (index !== -1) {
        const item = shapes[index];
        item.areaOverlay?.setMap(null);
        item.panelPolygons?.forEach(p => p.setMap(null));
        shapes.splice(index, 1);
        if (selectedIndex === index) {
          selectedIndex = null;
        } else if (selectedIndex !== null && selectedIndex > index) {
          selectedIndex--;
        }
        callbacks?.onShapesChanged?.(shapes.map(s => s.layoutAngleDeg ?? null));
      }
      if (currentDrawingMode) {
        mapDiv.style.cursor = "crosshair";
      }
    }
  );

  function calculatePanelsForAllShapes(panelConfig: PanelConfig): void {
    const allPanels: PanelPosition[] = [];
    let totalPanels = 0;
    let mergedRows = 0;
    let mergedColumns = 0;
    let mergedOrientation = 0;
    const mergedRowDetails: Array<{ rowId: number; panelCount: number }> = [];
    const mergedOriginalPolygons: naver.maps.LatLng[][][] = [];
    let validShapeCount = 0;

    for (let i = 0; i < shapes.length; i++) {
      const item = shapes[i];

      // 기존 패널 폴리곤 제거
      if (item.panelPolygons) {
        item.panelPolygons.forEach(p => p.setMap(null));
        item.panelPolygons = [];
      }

      const coords = getPolygonCoords(item.shape);
      if (!coords || coords.length < 3) {
        item.panelCount = 0;
        continue;
      }

      // shape별 config 적용 (layoutAngleDeg: null/undefined → 자동)
      const shapeConfig: PanelConfig = {
        ...panelConfig,
        layoutAngleDeg: item.layoutAngleDeg ?? undefined,
      };

      // 해당 shape만으로 계산
      const result = calculatePanelLayout([[coords]], shapeConfig);

      // rowId 충돌 방지를 위해 shape index * 10000 오프셋 적용
      const rowIdOffset = i * 10000;
      const remappedPanels = result.panels.map(panel => ({
        ...panel,
        polygonIndex: i,
        rowId: panel.rowId + rowIdOffset,
      }));

      allPanels.push(...remappedPanels);
      totalPanels += result.totalPanels;
      item.panelCount = result.totalPanels;

      if (validShapeCount === 0) {
        mergedOrientation = result.orientation;
      }
      mergedRows = Math.max(mergedRows, result.rows);
      mergedColumns = Math.max(mergedColumns, result.columns);
      mergedRowDetails.push(
        ...result.rowDetails.map(rd => ({
          rowId: rd.rowId + rowIdOffset,
          panelCount: rd.panelCount,
        }))
      );
      if (result.originalPolygons) {
        mergedOriginalPolygons.push(...result.originalPolygons);
      }

      validShapeCount++;
    }

    if (totalPanels === 0) return;

    const mergedLayout: PanelLayoutResult = {
      panels: allPanels,
      totalPanels,
      rows: mergedRows,
      columns: mergedColumns,
      orientation: mergedOrientation,
      rowDetails: mergedRowDetails,
      originalPolygons:
        mergedOriginalPolygons.length > 0 ? mergedOriginalPolygons : undefined,
    };

    callbacks?.onPanelsCalculated?.(totalPanels, mergedLayout);
  }

  // 컨트롤 객체 반환
  return {
    manager: drawingManager,
    undo: () => {
      if (historyManager) {
        historyManager.undo();
        selectedIndex = null;
        // shapes 배열을 historyManager의 현재 상태와 동기화
        const current = historyManager.getCurrentState();
        shapes.length = 0;
        shapes.push(...current);
        if (shapes.length > 0 && autoPanelLayout) {
          const latestConfig =
            callbacks?.getPanelConfig?.() ?? initialPanelConfig;
          calculatePanelsForAllShapes(latestConfig);
        } else {
          callbacks?.onPanelsCalculated?.(0, {
            panels: [],
            totalPanels: 0,
            rows: 0,
            columns: 0,
            orientation: 0,
            rowDetails: [],
          });
        }
        callbacks?.onShapesChanged?.(shapes.map(s => s.layoutAngleDeg ?? null));
      }
    },
    redo: () => {
      if (historyManager) {
        historyManager.redo();
        selectedIndex = null;
        const current = historyManager.getCurrentState();
        shapes.length = 0;
        shapes.push(...current);
        if (shapes.length > 0 && autoPanelLayout) {
          const latestConfig =
            callbacks?.getPanelConfig?.() ?? initialPanelConfig;
          calculatePanelsForAllShapes(latestConfig);
        } else {
          callbacks?.onPanelsCalculated?.(0, {
            panels: [],
            totalPanels: 0,
            rows: 0,
            columns: 0,
            orientation: 0,
            rowDetails: [],
          });
        }
        callbacks?.onShapesChanged?.(shapes.map(s => s.layoutAngleDeg ?? null));
      }
    },
    clear: () => {
      selectedIndex = null;
      if (historyManager) {
        historyManager.clear();
        shapes.length = 0; // historyManager가 items를 관리하므로 shapes도 동기화
      } else {
        shapes.forEach(removeItem);
        shapes.length = 0;
      }
      callbacks?.onShapesChanged?.([]);
    },
    getShapes: () => [...shapes],
    calculatePanels: calculatePanelsForAllShapes,
    clearPanels: () => {
      let clearedCount = 0;
      for (const item of shapes) {
        if (item.panelCount && item.panelCount > 0) {
          clearedCount += item.panelCount;
          item.panelCount = 0;
        }
        if (item.panelPolygons) {
          item.panelPolygons.forEach(p => p.setMap(null));
          item.panelPolygons = undefined;
        }
      }
      if (clearedCount > 0) {
        console.log(`${clearedCount}개의 패널 정보를 제거했습니다.`);
      }
    },
    setShapeAngle: (index: number, angle: number | null) => {
      if (index < 0 || index >= shapes.length) return;
      shapes[index].layoutAngleDeg = angle;
      const latestConfig = callbacks?.getPanelConfig?.() ?? initialPanelConfig;
      calculatePanelsForAllShapes(latestConfig);
      callbacks?.onShapesChanged?.(shapes.map(s => s.layoutAngleDeg ?? null));
    },
    removeShape: (index: number) => {
      if (index < 0 || index >= shapes.length) return;
      const item = shapes[index];

      // 선택된 shape라면 하이라이트 먼저 해제
      if (selectedIndex === index) {
        removeHighlight(item.shape);
      }

      // 패널 폴리곤 지도에서 제거
      item.panelPolygons?.forEach(p => p.setMap(null));

      // shape 지도에서 제거
      const shape = item.shape as unknown as DrawingShape;
      shape.setMap(null);
      item.areaOverlay?.setMap(null);

      // 선택 인덱스 재조정
      if (selectedIndex === index) {
        selectedIndex = null;
      } else if (selectedIndex !== null && selectedIndex > index) {
        selectedIndex--;
      }

      // shapes 배열에서 제거
      shapes.splice(index, 1);

      // 히스토리에 저장 (삭제 후 상태를 undo 가능하게)
      if (historyManager) {
        historyManager.saveState([...shapes]);
      }

      // 패널 재계산 (shapes가 남아있는 경우)
      if (shapes.length > 0) {
        const latestConfig =
          callbacks?.getPanelConfig?.() ?? initialPanelConfig;
        calculatePanelsForAllShapes(latestConfig);
      } else {
        // 마지막 구역 삭제: 총 패널 수 0으로 초기화
        callbacks?.onPanelsCalculated?.(0, {
          panels: [],
          totalPanels: 0,
          rows: 0,
          columns: 0,
          orientation: 0,
          rowDetails: [],
        });
      }

      // shapes 변경 알림
      callbacks?.onShapesChanged?.(shapes.map(s => s.layoutAngleDeg ?? null));
    },
  };
}

export { setupDrawingManager };
export type { DrawingManagerExtendedConfig };
