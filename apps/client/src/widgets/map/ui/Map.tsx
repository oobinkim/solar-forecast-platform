import { useCallback, useRef, useEffect, useState, useMemo } from "react";

import {
  type NaverMarkerConfig,
  type PanelLayoutResult,
  NaverMap,
  MapControl,
  useLODPanelRenderer,
} from "@src/features";
import { useEstimateStore } from "@src/entities";

const SOLARTEQ_LOCATION: naver.maps.LatLngObjectLiteral = {
  lat: 37.4166,
  lng: 126.8841,
};

const SOLARTEQ_MARKER: NaverMarkerConfig = {
  address: "광명시 양지로 21 유플래닛티타워",
};

interface MapProps {
  readonly selectedLocation?: {
    lat: number;
    lng: number;
    name?: string;
    address?: string;
  } | null;
  readonly onDrawingCompleted?: (data: {
    polygon: naver.maps.LatLngObjectLiteral[][];
    panelLayoutResult: PanelLayoutResult | null;
    totalPanels: number;
  }) => void;
  readonly onDrawingCleared?: () => void;
}

function Map({
  selectedLocation,
  onDrawingCompleted,
  onDrawingCleared,
}: MapProps) {
  const mapRef = useRef<naver.maps.Map | null>(null);
  const markerRef = useRef<naver.maps.Marker | null>(null);
  const [mapInstance, setMapInstance] = useState<naver.maps.Map | null>(null);
  const [drawnPolygons, setDrawnPolygons] = useState<
    naver.maps.LatLngObjectLiteral[][][] | undefined
  >(undefined);
  const [panelLayoutFromDrawing, setPanelLayoutFromDrawing] =
    useState<PanelLayoutResult | null>(null);
  const setMapType = useEstimateStore(state => state.setMapType);
  const setSelectedShapeIndex = useEstimateStore(
    state => state.setSelectedShapeIndex
  );
  const setSelectedShapeAngle = useEstimateStore(
    state => state.setSelectedShapeAngle
  );
  const setShapeAngles = useEstimateStore(state => state.setShapeAngles);
  const setTotalPanels = useEstimateStore(state => state.setTotalPanels);
  const setPanelLayoutResult = useEstimateStore(
    state => state.setPanelLayoutResult
  );
  const panelLayoutSettings = useEstimateStore(
    state => state.panelLayoutSettings
  );

  const mapCenter = useMemo(() => {
    if (selectedLocation?.lat && selectedLocation?.lng) {
      return { lat: selectedLocation.lat, lng: selectedLocation.lng };
    }
    return SOLARTEQ_LOCATION;
  }, [selectedLocation]);

  const mapMarker = useMemo(() => {
    if (selectedLocation) return undefined;
    return SOLARTEQ_MARKER;
  }, [selectedLocation]);

  // 선택된 위치가 변경되면 지도 중심과 마커 업데이트
  useEffect(() => {
    if (!mapRef.current || !selectedLocation) return;
    if (selectedLocation.lat === 0 || selectedLocation.lng === 0) return;

    const newCenter = new naver.maps.LatLng(
      selectedLocation.lat,
      selectedLocation.lng
    );

    mapRef.current.setCenter(newCenter);

    // 기존 마커 제거하고 새 마커 추가
    if (markerRef.current) {
      markerRef.current.setMap(null);
    }

    markerRef.current = new naver.maps.Marker({
      position: newCenter,
      map: mapRef.current,
      title: selectedLocation.name,
    });
  }, [selectedLocation]);

  const handleMapReady = useCallback((map: naver.maps.Map) => {
    mapRef.current = map;
    setMapInstance(map);
  }, []);

  const handleDrawingCompleted = useCallback(
    (data: {
      polygon: naver.maps.LatLngObjectLiteral[][];
      panelLayoutResult: PanelLayoutResult | null;
      totalPanels: number;
    }) => {
      setDrawnPolygons([data.polygon]);
      setPanelLayoutFromDrawing(data.panelLayoutResult);
      // Store에 값 저장
      setTotalPanels(data.totalPanels);
      if (data.panelLayoutResult) {
        setPanelLayoutResult(data.panelLayoutResult);
      }
      onDrawingCompleted?.(data);
    },
    [onDrawingCompleted, setTotalPanels, setPanelLayoutResult]
  );

  const handleDrawingCleared = useCallback(() => {
    console.log("handleDrawingCleared called");
    setDrawnPolygons(undefined);
    setPanelLayoutFromDrawing(null);
    // Store 값 초기화
    console.log(
      "Before Store reset - totalPanels:",
      useEstimateStore.getState().totalPanels
    );
    setTotalPanels(0);
    setPanelLayoutResult(null);
    console.log(
      "After Store reset - totalPanels:",
      useEstimateStore.getState().totalPanels
    );
    onDrawingCleared?.();
  }, [onDrawingCleared, setTotalPanels, setPanelLayoutResult]);

  const handlePanelsCalculated = useCallback(
    (totalPanels: number, layoutResult: PanelLayoutResult) => {
      console.debug({ totalPanels });
      console.log(
        "handlePanelsCalculated called with layoutResult:",
        layoutResult?.totalPanels
      );
      setPanelLayoutFromDrawing(layoutResult);
      // Store에 패널 개수와 레이아웃 결과 저장
      setTotalPanels(totalPanels);
      setPanelLayoutResult(layoutResult);
      console.log("panelLayoutFromDrawing updated");
    },
    [setTotalPanels, setPanelLayoutResult]
  );

  const handleShapeSelected = useCallback(
    (index: number, angle: number | null) => {
      setSelectedShapeIndex(index);
      setSelectedShapeAngle(angle);
    },
    [setSelectedShapeIndex, setSelectedShapeAngle]
  );

  const prevShapeCountRef = useRef(0);

  const handleShapesChanged = useCallback(
    (angles: (number | null)[]) => {
      const previousShapeCount = prevShapeCountRef.current;
      setShapeAngles(angles);
      // shape 개수가 변경될 때만 선택 해제 (각도 업데이트 시에는 해제 안 함)
      if (angles.length !== previousShapeCount) {
        setSelectedShapeIndex(null);
        setSelectedShapeAngle(null);
        prevShapeCountRef.current = angles.length;
      }
      // 마지막 구역 삭제 시: 그리기 결과도 초기화
      if (previousShapeCount > 0 && angles.length === 0) {
        console.log("Last shape removed - clearing all");
        setDrawnPolygons(undefined);
        setPanelLayoutFromDrawing(null);
        // Store 값 초기화 추가
        console.log(
          "Before Store reset (shapesChanged) - totalPanels:",
          useEstimateStore.getState().totalPanels
        );
        setTotalPanels(0);
        setPanelLayoutResult(null);
        console.log(
          "After Store reset (shapesChanged) - totalPanels:",
          useEstimateStore.getState().totalPanels
        );
        onDrawingCleared?.();
      }
    },
    [
      setShapeAngles,
      setSelectedShapeIndex,
      setSelectedShapeAngle,
      onDrawingCleared,
      setTotalPanels,
      setPanelLayoutResult,
    ]
  );

  const panelConfig = useMemo(
    () => ({
      widthMm: 1303,
      heightMm: 2384,
      gapMm: 10,
      rowGapMm: panelLayoutSettings.rowGapMm,
      boundarySetbackM: panelLayoutSettings.boundarySetbackM,
      modulePaddingMm: panelLayoutSettings.modulePaddingMm,
      maintenanceRowInterval: panelLayoutSettings.maintenanceRowInterval,
    }),
    [panelLayoutSettings]
  );

  // DrawingManager의 패널 계산 결과를 LOD 렌더러에 전달 (노란색)
  useLODPanelRenderer({
    map: mapInstance,
    panelLayoutResult: panelLayoutFromDrawing,
    enabled: true,
    color: { stroke: "#FFA500", fill: "#FFD700" },
  });

  return (
    <div className="relative">
      <NaverMap
        center={mapCenter}
        zoom={19}
        height="100dvh"
        marker={mapMarker}
        controls={{
          scaleControl: false,
        }}
        onMapReady={handleMapReady}
        enablePanelLayout={false}
        enableLODRenderer={false}
        polygons={drawnPolygons}
      />
      <MapControl
        map={mapInstance}
        enableAreaCalculation={true}
        enablePanelLayout={true}
        panelConfig={panelConfig}
        onShapeSelected={handleShapeSelected}
        onShapesChanged={handleShapesChanged}
        onPanelsCalculated={handlePanelsCalculated}
        onDrawingCompleted={handleDrawingCompleted}
        onDrawingCleared={handleDrawingCleared}
        onMapTypeChanged={setMapType}
        className="absolute top-3 right-3"
      />
    </div>
  );
}

export { Map };
