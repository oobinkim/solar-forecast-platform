import { type RefObject, useEffect } from "react";

interface UseMapResizeParams {
  map: naver.maps.Map | null;
  containerRef: RefObject<HTMLDivElement | null>;
}

export function useMapResize({ map, containerRef }: UseMapResizeParams) {
  useEffect(() => {
    if (!map) {
      return;
    }
    const node = containerRef.current;
    if (!node) {
      return;
    }
    const handleResize = () => {
      map.autoResize();
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(node);
    window.addEventListener("resize", handleResize);
    handleResize();
    return () => {
      window.removeEventListener("resize", handleResize);
      resizeObserver.disconnect();
    };
  }, [map, containerRef]);
}
