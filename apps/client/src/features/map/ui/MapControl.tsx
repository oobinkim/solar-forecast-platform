import { useCallback, useEffect, useRef, useState } from "react";

import { SegmentedButton, ToolButton } from "@solarteq/design-system";

import { useEstimateStore } from "@src/entities";
import { cm } from "@src/shared";

import { type ShapeWithOverlay, useDrawingManager } from "../lib";
import type { PanelConfig, PanelLayoutResult } from "../model";

import { IconDraw, IconReset, IconUndo, IconRedo } from ".";

interface MapTypeControlProps {
  readonly map: naver.maps.Map | null;
  className?: string;
  readonly enableAreaCalculation?: boolean;
  readonly enablePanelLayout?: boolean;
  readonly panelConfig?: PanelConfig;
  readonly onShapeSelected?: (index: number, angle: number | null) => void;
  readonly onPanelsCalculated?: (
    totalPanels: number,
    layoutResult: PanelLayoutResult
  ) => void;
  readonly onDrawingCompleted?: (data: {
    polygon: naver.maps.LatLngObjectLiteral[][];
    panelLayoutResult: PanelLayoutResult | null;
    totalPanels: number;
  }) => void;
  readonly onDrawingCleared?: () => void;
  readonly onMapTypeChanged?: (mapType: "normal" | "satellite") => void;
  readonly onShapesChanged?: (angles: (number | null)[]) => void;
}

export function MapControl({
  map,
  className = "",
  enableAreaCalculation = false,
  enablePanelLayout = false,
  panelConfig,
  onShapeSelected,
  onPanelsCalculated,
  onDrawingCompleted,
  onDrawingCleared,
  onMapTypeChanged,
  onShapesChanged,
}: MapTypeControlProps) {
  const [currentMapType, setCurrentMapType] = useState<string>("normal");
  const [currentTool, setCurrentTool] = useState<string[]>([]);
  const selectedShapeIndex = useEstimateStore(
    state => state.selectedShapeIndex
  );
  const selectedShapeAngle = useEstimateStore(
    state => state.selectedShapeAngle
  );
  const pendingRemoveShapeIndex = useEstimateStore(
    state => state.pendingRemoveShapeIndex
  );
  const setPendingRemoveShapeIndex = useEstimateStore(
    state => state.setPendingRemoveShapeIndex
  );
  const setSelectedShapeIndex = useEstimateStore(
    state => state.setSelectedShapeIndex
  );
  const setSelectedShapeAngle = useEstimateStore(
    state => state.setSelectedShapeAngle
  );
  const setShapeAngles = useEstimateStore(state => state.setShapeAngles);
  const changeMapTypeRef = useRef<
    ((mapTypeId: naver.maps.MapTypeId) => void) | null
  >(null);
  const drawingManagerRefLocal =
    useRef<
      ReturnType<typeof useDrawingManager>["drawingManagerRef"]["current"]
    >(null);

  const isDrawingRefLocal = useRef<{ current: boolean } | null>(null);

  const handleDrawingEnded = useCallback(() => {
    // DrawingManager 드로잉 모드 명시적 종료
    if (drawingManagerRefLocal.current) {
      drawingManagerRefLocal.current.manager.setOptions(
        "drawingMode",
        undefined
      );
    }
    // isDrawingRef도 false로 설정
    if (isDrawingRefLocal.current) {
      isDrawingRefLocal.current.current = false;
    }
    setCurrentTool([]);

    // 그려진 폴리곤 데이터 수집 후 콜백 호출
    // 패널 레이아웃이 활성화된 경우는 handlePanelsCalculated에서 호출
    if (!enablePanelLayout && drawingManagerRefLocal.current) {
      const shapes = drawingManagerRefLocal.current.getShapes();
      const polygons = shapes
        .filter(
          (shape): shape is ShapeWithOverlay & { shape: naver.maps.Polygon } =>
            (shape.shape as unknown) instanceof naver.maps.Polygon
        )
        .map(shape => {
          const path = shape.shape.getPath();
          const coords: naver.maps.LatLngObjectLiteral[] = [];

          // path가 KVO 배열인지 일반 배열인지 확인
          const pathLength =
            "getLength" in path ? path.getLength() : path.length;

          for (let i = 0; i < pathLength; i++) {
            const point = "getAt" in path ? path.getAt(i) : path[i];
            coords.push({
              lat: point.y,
              lng: point.x,
            });
          }

          return coords;
        });

      if (polygons.length > 0) {
        onDrawingCompleted?.({
          polygon: polygons,
          panelLayoutResult: null,
          totalPanels: 0,
        });
      }
    }
  }, [enablePanelLayout, onDrawingCompleted]);

  const handleDrawingModeChanged = useCallback(
    (mode: naver.maps.drawing.DrawingMode | null) => {
      // 드로잉 모드 변경 감지만 수행
      // 툴 상태는 버튼 클릭으로만 제어
      console.debug({ mode });
    },
    []
  );

  const handlePanelsCalculated = useCallback(
    (totalPanels: number, layoutResult: PanelLayoutResult) => {
      // 부모 콜백 호출
      onPanelsCalculated?.(totalPanels, layoutResult);

      // 드로잉 완료 데이터에 패널 정보 포함
      if (drawingManagerRefLocal.current) {
        const shapes = drawingManagerRefLocal.current.getShapes();
        const polygons = shapes
          .filter(
            (
              shape
            ): shape is ShapeWithOverlay & { shape: naver.maps.Polygon } =>
              (shape.shape as unknown) instanceof naver.maps.Polygon
          )
          .map(shape => {
            const path = shape.shape.getPath();
            const coords: naver.maps.LatLngObjectLiteral[] = [];
            const pathLength =
              "getLength" in path ? path.getLength() : path.length;
            for (let i = 0; i < pathLength; i++) {
              const point = "getAt" in path ? path.getAt(i) : path[i];
              coords.push({ lat: point.y, lng: point.x });
            }
            return coords;
          });

        if (polygons.length > 0) {
          onDrawingCompleted?.({
            polygon: polygons,
            panelLayoutResult: layoutResult,
            totalPanels: totalPanels,
          });
        }
      }
    },
    [onPanelsCalculated, onDrawingCompleted]
  );

  const {
    drawingManagerRef,
    isDrawingRef,
    toggleDrawingMode,
    clearAll,
    updatePanelConfig,
    setShapeAngle,
    undo,
    redo,
    removeShape,
    canUndo,
    canRedo,
  } = useDrawingManager({
    map,
    enableAreaCalculation,
    enablePanelLayout,
    enableUndoRedo: true,
    panelConfig,
    onDrawingEnded: handleDrawingEnded,
    onDrawingModeChanged: handleDrawingModeChanged,
    onPanelsCalculated: handlePanelsCalculated,
    onShapeSelected,
    onShapesChanged,
  });

  // drawingManagerRef와 isDrawingRef 참조 연결
  useEffect(() => {
    drawingManagerRefLocal.current = drawingManagerRef.current;
    isDrawingRefLocal.current = isDrawingRef;
  });

  // selectedShapeAngle 변경 시 해당 shape 재계산
  useEffect(() => {
    if (selectedShapeIndex === null) return;
    setShapeAngle(selectedShapeIndex, selectedShapeAngle);
  }, [selectedShapeAngle, selectedShapeIndex, setShapeAngle]);

  // pendingRemoveShapeIndex 처리 (Step2DrawPolygon → MapControl 삭제 명령 채널)
  useEffect(() => {
    if (pendingRemoveShapeIndex === null) return;
    removeShape(pendingRemoveShapeIndex);
    setPendingRemoveShapeIndex(null);
  }, [pendingRemoveShapeIndex, removeShape, setPendingRemoveShapeIndex]);

  // panelConfig 변경 시 DrawingManager 재초기화 없이 재계산
  useEffect(() => {
    if (!enablePanelLayout || !panelConfig) return;
    updatePanelConfig(panelConfig);
  }, [panelConfig, enablePanelLayout, updatePanelConfig]);

  const changeMapType = useCallback(
    (mapTypeId: naver.maps.MapTypeId): void => {
      if (!map) return;

      const currentMapType = map.getMapTypeId();

      if (currentMapType !== mapTypeId) {
        // Clear all drawings when map type changes
        clearAll();
        setSelectedShapeIndex(null);
        setSelectedShapeAngle(null);
        setShapeAngles([]);
        map.setMapTypeId(mapTypeId);
        setCurrentMapType(mapTypeId);

        // 지도 타입 변경 알림
        const mapType =
          mapTypeId === naver.maps.MapTypeId.SATELLITE ? "satellite" : "normal";
        onMapTypeChanged?.(mapType);
      }
    },
    [
      map,
      clearAll,
      onDrawingCleared,
      setSelectedShapeIndex,
      setSelectedShapeAngle,
      setShapeAngles,
      onMapTypeChanged,
    ]
  );

  useEffect(() => {
    if (!map) {
      return;
    }

    // Set up map type control
    changeMapTypeRef.current = changeMapType;

    // Set initial map type asynchronously
    const timer = setTimeout(() => {
      setCurrentMapType(map.getMapTypeId());
    }, 0);

    return () => {
      clearTimeout(timer);
    };
  }, [map, clearAll, changeMapType]);

  if (!map) {
    return null;
  }

  return (
    <div className={cm("flex flex-col items-end gap-[16px]", className)}>
      <SegmentedButton
        matrix="row"
        value={currentMapType}
        onChange={setCurrentMapType}
      >
        <SegmentedButton.Item
          value="normal"
          onClick={() =>
            changeMapTypeRef.current?.(naver.maps.MapTypeId.NORMAL)
          }
        >
          <SegmentedButton.Text>일반지도</SegmentedButton.Text>
        </SegmentedButton.Item>
        <SegmentedButton.Item
          value="satellite"
          onClick={() =>
            changeMapTypeRef.current?.(naver.maps.MapTypeId.SATELLITE)
          }
        >
          <SegmentedButton.Text>위성지도</SegmentedButton.Text>
        </SegmentedButton.Item>
      </SegmentedButton>
      <ToolButton
        matrix="column"
        value={currentTool}
        onChange={value =>
          setCurrentTool(Array.isArray(value) ? value : [value])
        }
      >
        <ToolButton.Item
          value="draw"
          onClick={() => {
            const wasDrawing = isDrawingRef.current;
            toggleDrawingMode();
            // 토글 후 상태가 반대가 되므로
            if (!wasDrawing) {
              setCurrentTool(["draw"]);
            } else {
              setCurrentTool([]);
            }
          }}
        >
          <ToolButton.Icon className="!flex items-center justify-center">
            <IconDraw
              className={cm(
                currentTool.includes("draw")
                  ? "text-white"
                  : "text-font-primary group-active:text-white"
              )}
            />
          </ToolButton.Icon>
        </ToolButton.Item>
        <ToolButton.Item>
          <ToolButton.Icon
            className="!flex items-center justify-center"
            onClick={() => {
              // Clear all drawn shapes
              console.log("Delete button clicked in MapControl");
              clearAll();
              setCurrentTool([]);
              setSelectedShapeIndex(null);
              setSelectedShapeAngle(null);
              setShapeAngles([]);
            }}
          >
            <IconReset className="text-font-primary group-active:text-white" />
          </ToolButton.Icon>
        </ToolButton.Item>
        <ToolButton.Item>
          <ToolButton.Icon
            className={cm(
              "!flex items-center justify-center",
              !canUndo && "pointer-events-none opacity-40"
            )}
            onClick={() => {
              if (canUndo) undo();
            }}
          >
            <IconUndo className="text-font-primary group-active:text-white" />
          </ToolButton.Icon>
        </ToolButton.Item>
        <ToolButton.Item>
          <ToolButton.Icon
            className={cm(
              "!flex items-center justify-center",
              !canRedo && "pointer-events-none opacity-40"
            )}
            onClick={() => {
              if (canRedo) redo();
            }}
          >
            <IconRedo className="text-font-primary group-active:text-white" />
          </ToolButton.Icon>
        </ToolButton.Item>
      </ToolButton>
    </div>
  );
}
