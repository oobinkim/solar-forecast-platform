import type { LODLevel } from "../../model";

import { LOD_HIGH, LOD_LOW, LOD_MEDIUM } from "./lodConstants";

const HIGH_ZOOM_LEVEL = 20;
const MEDIUM_ZOOM_LEVEL = 19;

export function calculateLOD(zoom: number): LODLevel {
  if (zoom >= HIGH_ZOOM_LEVEL) {
    return LOD_HIGH;
  }

  if (zoom >= MEDIUM_ZOOM_LEVEL) {
    return LOD_MEDIUM;
  }

  return LOD_LOW;
}
