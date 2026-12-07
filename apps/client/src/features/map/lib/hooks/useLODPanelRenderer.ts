import { useCallback, useEffect, useRef } from "react";

import { aggregatePanels, calculateLOD } from "../panel";
import type { LODLevel, PanelLayoutResult } from "../../model";

import { LOD_HIGH, LOD_MEDIUM } from "../panel/lodConstants";

interface UseLODPanelRendererParams {
  map: naver.maps.Map | null;
  panelLayoutResult: PanelLayoutResult | null;
  enabled: boolean;
  color?: {
    stroke: string;
    fill: string;
  };
}

const MAX_HIGH_LEVEL_PANELS = 500;

const getPolygonStyle = (
  level: LODLevel,
  color: { stroke: string; fill: string }
) => {
  if (level === LOD_HIGH) {
    return {
      strokeWeight: 1,
      strokeColor: color.stroke,
      strokeOpacity: 0.8,
      fillColor: color.fill,
      fillOpacity: 0.3,
    };
  }

  if (level === LOD_MEDIUM) {
    return {
      strokeWeight: 2,
      strokeColor: color.stroke,
      strokeOpacity: 0.7,
      fillColor: color.fill,
      fillOpacity: 0.4,
    };
  }

  return {
    strokeWeight: 2,
    strokeColor: color.stroke,
    strokeOpacity: 0.6,
    fillColor: color.fill,
    fillOpacity: 0.5,
  };
};

export function useLODPanelRenderer({
  map,
  panelLayoutResult,
  enabled,
  color = { stroke: "#ff6b35", fill: "#ff6b35" },
}: UseLODPanelRendererParams) {
  const polygonsRef = useRef<naver.maps.Polygon[]>([]);
  const previousLevelRef = useRef<LODLevel | null>(null);
  const panelLayoutIdRef = useRef<string>("");

  const clearPolygons = useCallback(() => {
    polygonsRef.current.forEach(polygon => {
      polygon.setMap(null);
    });
    polygonsRef.current = [];
  }, []);

  const createPolygonsForLevel = useCallback(
    (level: LODLevel) => {
      if (!map || !panelLayoutResult) return;

      clearPolygons();

      const lodData = aggregatePanels(panelLayoutResult, level);
      const style = getPolygonStyle(level, color);

      if (level === LOD_HIGH && lodData.individualPanels) {
        polygonsRef.current = lodData.individualPanels.map(
          panel =>
            new naver.maps.Polygon({
              map,
              paths: [panel.corners],
              ...style,
              visible: true,
            })
        );
      } else if (level === LOD_MEDIUM && lodData.rowPanels) {
        polygonsRef.current = lodData.rowPanels.map(
          rowPanel =>
            new naver.maps.Polygon({
              map,
              paths: [rowPanel.bounds],
              ...style,
              visible: true,
            })
        );
      } else if (lodData.fullPanels) {
        polygonsRef.current = lodData.fullPanels.map(
          fullPanel =>
            new naver.maps.Polygon({
              map,
              paths: [fullPanel.bounds],
              ...style,
              visible: true,
            })
        );
      }
    },
    [map, panelLayoutResult, color, clearPolygons]
  );

  const renderPanels = useCallback(() => {
    console.log("renderPanels called", {
      hasMap: !!map,
      hasLayout: !!panelLayoutResult,
      enabled,
      totalPanels: panelLayoutResult?.totalPanels,
    });

    if (!map || !panelLayoutResult || !enabled) {
      console.log("renderPanels early return:", {
        hasMap: !!map,
        hasLayout: !!panelLayoutResult,
        enabled,
      });
      clearPolygons();
      panelLayoutIdRef.current = "";
      previousLevelRef.current = null;
      console.log("111111 ", previousLevelRef);
      console.log("2222", previousLevelRef.current);
      return;
    }

    const viewport = map.getBounds() as naver.maps.LatLngBounds | null;
    if (!viewport) {
      clearPolygons();
      panelLayoutIdRef.current = "";
      previousLevelRef.current = null;
      return;
    }

    const currentZoom = map.getZoom();
    let level = calculateLOD(currentZoom);

    if (
      level === LOD_HIGH &&
      panelLayoutResult.totalPanels > MAX_HIGH_LEVEL_PANELS
    ) {
      level = LOD_MEDIUM;
    }

    const currentLayoutId = `${panelLayoutResult.totalPanels}-${panelLayoutResult.panels.length}`;
    const layoutChanged = panelLayoutIdRef.current !== currentLayoutId;

    if (layoutChanged) {
      panelLayoutIdRef.current = currentLayoutId;
      previousLevelRef.current = null;
    }

    if (layoutChanged || previousLevelRef.current !== level) {
      previousLevelRef.current = level;
      createPolygonsForLevel(level);
    }
  }, [map, panelLayoutResult, enabled, clearPolygons, createPolygonsForLevel]);

  useEffect(() => {
    if (!map) {
      clearPolygons();
      panelLayoutIdRef.current = "";
      previousLevelRef.current = null;
      return;
    }

    const update = () => renderPanels();

    const idleListener = naver.maps.Event.addListener(map, "idle", update);
    const zoomListener = naver.maps.Event.addListener(
      map,
      "zoom_changed",
      update
    );

    update();

    return () => {
      naver.maps.Event.removeListener(idleListener);
      naver.maps.Event.removeListener(zoomListener);
    };
  }, [map, renderPanels, clearPolygons]);

  useEffect(() => {
    if (panelLayoutResult) {
      renderPanels();
    }
  }, [panelLayoutResult, renderPanels]);

  return {
    polygons: polygonsRef,
    clearPolygons,
  };
}
