import { useLayoutEffect, useState } from "react";

import type { PanelConfig, PanelLayoutResult } from "../../model";
import { calculatePanelLayout } from "../panel";
import { toLatLng } from "../utils";

interface UsePanelLayoutOptions {
  /**
   * polygons: 다중 폴리곤
   * polygons[i] = [ outerRing, holeRing1?, holeRing2?, ... ]
   */
  readonly polygons?: naver.maps.LatLngLiteral[][][];
  readonly panelConfig?: PanelConfig;
  readonly enabled?: boolean;
}

export function usePanelLayout({
  polygons,
  panelConfig,
  enabled = false,
}: UsePanelLayoutOptions) {
  const [layoutResult, setLayoutResult] = useState<PanelLayoutResult | null>(
    null
  );

  useLayoutEffect(() => {
    if (!enabled || !polygons || polygons.length === 0 || !panelConfig) {
      requestAnimationFrame(() => setLayoutResult(null));
      return;
    }

    const polygonLatLngs = polygons
      .filter(polygon => Array.isArray(polygon) && polygon.length > 0)
      .map(rings =>
        rings
          .filter(ring => Array.isArray(ring) && ring.length >= 3)
          .map(ring => ring.map(toLatLng))
      )
      .filter(rings => rings.length > 0);

    if (polygonLatLngs.length === 0) {
      requestAnimationFrame(() => setLayoutResult(null));
      return;
    }

    const result = calculatePanelLayout(polygonLatLngs, panelConfig);
    requestAnimationFrame(() => setLayoutResult(result));
  }, [polygons, panelConfig, enabled]);

  return layoutResult;
}
