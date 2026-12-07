import { Map, WebUi } from "@src/widgets";
import { useEstimateStore } from "@src/entities";

/**
 * Estimate page - Map과 WebUI 조합
 */
function EstimatePage() {
  const {
    selectedLocation,
    setHasDrawnPolygon,
    setDrawnPolygon,
    setPanelLayoutResult,
    setTotalPanels,
  } = useEstimateStore();

  return (
    <div className="relative">
      <Map
        selectedLocation={selectedLocation}
        onDrawingCompleted={data => {
          setHasDrawnPolygon(true);
          setDrawnPolygon(data.polygon);
          setPanelLayoutResult(data.panelLayoutResult);
          setTotalPanels(data.totalPanels);
        }}
        onDrawingCleared={() => {
          setHasDrawnPolygon(false);
          setDrawnPolygon([]);
          setPanelLayoutResult(null);
          setTotalPanels(0);
        }}
      />
      <WebUi />
    </div>
  );
}

export default EstimatePage;
