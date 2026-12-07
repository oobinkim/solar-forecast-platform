import { useCallback, useEffect, useRef, useState } from "react";

import type { PanelConfig, PanelLayoutResult } from "../../model";

import { setupDrawingManager, type DrawingManagerControls } from "../drawing";

interface UseDrawingManagerOptions {
  readonly map: naver.maps.Map | null;
  readonly enableAreaCalculation?: boolean;
  readonly enablePanelLayout?: boolean;
  readonly enableUndoRedo?: boolean;
  readonly disableRightClick?: boolean;
  readonly panelConfig?: PanelConfig;
  readonly polygonOptions?: naver.maps.PolygonOptions;
  readonly onDrawingEnded?: () => void;
  readonly onDrawingModeChanged?: (
    mode: naver.maps.drawing.DrawingMode | null
  ) => void;
  readonly onPanelsCalculated?: (
    totalPanels: number,
    layoutResult: PanelLayoutResult
  ) => void;
  readonly onStateChanged?: (canUndo: boolean, canRedo: boolean) => void;
  readonly onShapeSelected?: (index: number, angle: number | null) => void;
  readonly onShapesChanged?: (angles: (number | null)[]) => void;
}

export function useDrawingManager({
  map,
  enableAreaCalculation = false,
  enablePanelLayout = false,
  enableUndoRedo = false,
  disableRightClick = false,
  panelConfig,
  polygonOptions,
  onDrawingEnded,
  onDrawingModeChanged,
  onPanelsCalculated,
  onStateChanged,
  onShapeSelected,
  onShapesChanged,
}: UseDrawingManagerOptions) {
  const drawingManagerRef = useRef<DrawingManagerControls | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const isDrawingRef = useRef<boolean>(false);
  const panelConfigRef = useRef(panelConfig);
  const onDrawingEndedRef = useRef(onDrawingEnded);
  const onDrawingModeChangedRef = useRef(onDrawingModeChanged);
  const onPanelsCalculatedRef = useRef(onPanelsCalculated);
  const onStateChangedRef = useRef(onStateChanged);
  const onShapeSelectedRef = useRef(onShapeSelected);
  const onShapesChangedRef = useRef(onShapesChanged);

  // Update refs when callbacks change
  useEffect(() => {
    panelConfigRef.current = panelConfig;
    onDrawingEndedRef.current = onDrawingEnded;
    onDrawingModeChangedRef.current = onDrawingModeChanged;
    onPanelsCalculatedRef.current = onPanelsCalculated;
    onStateChangedRef.current = onStateChanged;
    onShapeSelectedRef.current = onShapeSelected;
    onShapesChangedRef.current = onShapesChanged;
  });

  useEffect(() => {
    if (!map) {
      return;
    }

    // Reset undo/redo state when drawing manager is re-initialized
    setCanUndo(false);
    setCanRedo(false);

    // Initialize unified DrawingManager with configuration
    drawingManagerRef.current = setupDrawingManager(
      map,
      {
        enabled: true,
        modes: [naver.maps.drawing.DrawingMode.POLYGON],
        showArea: enableAreaCalculation,
        autoPanelLayout: enablePanelLayout,
        enableUndoRedo,
        disableRightClick,
        panelConfig: panelConfig ?? undefined,
        polygonOptions: polygonOptions
          ? {
              fillColor: polygonOptions.fillColor ?? "#00a0e9",
              fillOpacity: polygonOptions.fillOpacity ?? 0.3,
              strokeColor: polygonOptions.strokeColor ?? "#00a0e9",
              strokeWeight: polygonOptions.strokeWeight ?? 3,
              strokeOpacity: polygonOptions.strokeOpacity ?? 1,
              paths: polygonOptions.paths ?? [],
            }
          : {
              fillColor: "#00a0e9",
              fillOpacity: 0.3,
              strokeColor: "#00a0e9",
              strokeWeight: 3,
              strokeOpacity: 1,
              paths: [],
            },
      },
      {
        onPanelsCalculated: (...args) =>
          onPanelsCalculatedRef.current?.(...args),
        onStateChanged: (canUndo, canRedo) => {
          setCanUndo(canUndo);
          setCanRedo(canRedo);
          onStateChangedRef.current?.(canUndo, canRedo);
        },
        onShapesChanged: (...args) => onShapesChangedRef.current?.(...args),
        getPanelConfig: () => panelConfigRef.current,
        onShapeSelected: (...args) => onShapeSelectedRef.current?.(...args),
      }
    );

    // Register event listeners
    const manager = drawingManagerRef.current.manager;

    const addedListener = naver.maps.Event.addListener(
      manager,
      "drawing_added",
      () => {
        onDrawingEndedRef.current?.();
      }
    );
    const changedListener = naver.maps.Event.addListener(
      manager,
      "drawing_changed",
      (mode: naver.maps.drawing.DrawingMode | null) => {
        onDrawingModeChangedRef.current?.(mode);
      }
    );

    return () => {
      naver.maps.Event.removeListener(addedListener);
      naver.maps.Event.removeListener(changedListener);
      if (drawingManagerRef.current) {
        drawingManagerRef.current.manager.destroy();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    map,
    enableAreaCalculation,
    enablePanelLayout,
    enableUndoRedo,
    disableRightClick,
    polygonOptions,
  ]);

  const toggleDrawingMode = () => {
    const manager = drawingManagerRef.current;
    if (!manager) {
      return;
    }

    if (isDrawingRef.current) {
      // Stop drawing
      manager.manager.setOptions("drawingMode", undefined);
      isDrawingRef.current = false;
    } else {
      // Start drawing
      manager.manager.setOptions(
        "drawingMode",
        naver.maps.drawing.DrawingMode.POLYGON
      );
      isDrawingRef.current = true;
    }
  };

  const clearAll = () => {
    const manager = drawingManagerRef.current;
    if (manager) {
      manager.clear();
    }
    isDrawingRef.current = false;
  };

  const stopDrawing = () => {
    const manager = drawingManagerRef.current;
    if (manager) {
      manager.manager.setOptions("drawingMode", undefined);
    }
    isDrawingRef.current = false;
  };

  const updatePanelConfig = useCallback(
    (newConfig: UseDrawingManagerOptions["panelConfig"]) => {
      const manager = drawingManagerRef.current;
      if (manager && newConfig) {
        panelConfigRef.current = newConfig;
        manager.calculatePanels(newConfig);
      }
    },
    [] // drawingManagerRef와 panelConfigRef는 ref이므로 의존성 불필요
  );

  const setShapeAngle = useCallback(
    (index: number, angle: number | null) => {
      drawingManagerRef.current?.setShapeAngle(index, angle);
    },
    [] // drawingManagerRef는 ref이므로 의존성 불필요
  );

  const undo = useCallback(() => {
    drawingManagerRef.current?.undo();
  }, []);

  const redo = useCallback(() => {
    drawingManagerRef.current?.redo();
  }, []);

  const removeShape = useCallback((index: number) => {
    drawingManagerRef.current?.removeShape(index);
  }, []);

  return {
    drawingManagerRef,
    isDrawingRef,
    toggleDrawingMode,
    clearAll,
    stopDrawing,
    updatePanelConfig,
    setShapeAngle,
    undo,
    redo,
    removeShape,
    canUndo,
    canRedo,
  };
}
