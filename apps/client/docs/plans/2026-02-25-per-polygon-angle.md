# 폴리곤별 패널 배치 방향 개별 조절 구현 계획

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 지도에서 폴리곤을 클릭하면 해당 폴리곤의 패널 배치 방향만 개별 조절할 수 있도록 구현한다.

**Architecture:** setupDrawingManager 내부에 선택 상태(`selectedIndex`)를 유지하고, 폴리곤 클릭 시 하이라이트 + `onShapeSelected` 콜백으로 store에 전달한다. Zustand store에 `selectedShapeIndex`, `selectedShapeAngle`을 추가하고 기존 전역 `layoutAngleDeg`를 제거한다. `calculatePanelsForAllShapes`는 각 shape의 `layoutAngleDeg`를 개별 config로 주입하여 호출한다.

**Tech Stack:** React, TypeScript, Zustand (devtools), Naver Maps Drawing API, Vitest

**Design Doc:** `docs/plans/2026-02-25-per-polygon-angle-design.md`

---

### Task 1: Store 변경 — `layoutAngleDeg` 제거 및 per-shape 상태 추가

**Files:**
- Modify: `src/entities/estimate/model/useEstimateStore.ts`

**Step 1: `EstimateState` 인터페이스 수정**

`layoutAngleDeg: number | null` 라인을 아래로 교체한다:

```typescript
// 제거
/** 패널 배치 방향 각도 (도, 0=정남향). null이면 자동(긴 변 기준) */
layoutAngleDeg: number | null;

// 추가
/** 선택된 도형 인덱스 (setupDrawingManager shapes 배열 기준). null이면 미선택 */
selectedShapeIndex: number | null;
/** 선택된 도형의 배치 방향 각도 (도). null이면 자동 */
selectedShapeAngle: number | null;
```

**Step 2: `EstimateActions` 인터페이스 수정**

```typescript
// 제거
/** 패널 배치 방향 각도 설정 */
setLayoutAngleDeg: (deg: number | null) => void;

// 추가
/** 선택된 도형 인덱스 설정 */
setSelectedShapeIndex: (index: number | null) => void;
/** 선택된 도형의 배치 방향 각도 설정 */
setSelectedShapeAngle: (angle: number | null) => void;
```

**Step 3: `initialState` 수정**

```typescript
// 제거
layoutAngleDeg: null,

// 추가
selectedShapeIndex: null,
selectedShapeAngle: null,
```

**Step 4: store actions 수정**

```typescript
// 제거
setLayoutAngleDeg: (deg: number | null) => {
  set({ layoutAngleDeg: deg }, false, "setLayoutAngleDeg");
},

// 추가
setSelectedShapeIndex: (index: number | null) => {
  set({ selectedShapeIndex: index }, false, "setSelectedShapeIndex");
},
setSelectedShapeAngle: (angle: number | null) => {
  set({ selectedShapeAngle: angle }, false, "setSelectedShapeAngle");
},
```

**Step 5: TypeScript 에러 확인**

```bash
npx tsc --noEmit 2>&1 | head -50
```

Expected: `layoutAngleDeg`를 참조하는 파일에서 타입 에러 발생 (Step2DrawPolygon, MapControl, Map.tsx). 이후 Task에서 해결한다.

**Step 6: Commit**

```bash
git add src/entities/estimate/model/useEstimateStore.ts
git commit -m "feat: store에 selectedShapeIndex/Angle 추가, layoutAngleDeg 제거"
```

---

### Task 2: `setupDrawingManager.ts` — per-shape 선택 및 계산

**Files:**
- Modify: `src/features/map/lib/drawing/setupDrawingManager.ts`

이 파일이 가장 많이 변경된다. 전체 변경 사항을 단계별로 설명한다.

**Step 1: 인터페이스 수정 — `ShapeWithOverlay`**

`panelCount?: number;` 다음 줄에 추가:

```typescript
export interface ShapeWithOverlay {
  shape: naver.maps.drawing.DrawingOverlay;
  areaOverlay?: naver.maps.Marker;
  panelCount?: number;
  panelPolygons?: naver.maps.Polygon[];
  layoutAngleDeg?: number | null;   // 추가: per-shape 배치 방향. null=자동
}
```

**Step 2: `DrawingManagerControls` 인터페이스에 `setShapeAngle` 추가**

```typescript
export interface DrawingManagerControls {
  readonly manager: naver.maps.drawing.DrawingManager;
  readonly undo: () => void;
  readonly redo: () => void;
  readonly clear: () => void;
  readonly getShapes: () => ShapeWithOverlay[];
  readonly calculatePanels: (panelConfig: PanelConfig) => void;
  readonly clearPanels: () => void;
  readonly setShapeAngle: (index: number, angle: number | null) => void; // 추가
}
```

**Step 3: `DrawingManagerCallbacks`에 `onShapeSelected` 추가**

```typescript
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
  readonly onShapeSelected?: (index: number, angle: number | null) => void; // 추가
}
```

**Step 4: `import` 에 `PanelPosition` 추가**

```typescript
import type {
  NaverDrawingConfig,
  PanelConfig,
  PanelLayoutResult,
  PanelPosition,  // 추가
} from "../../model";
```

**Step 5: `setupDrawingManager` 함수 내부 — 선택 상태 변수 추가**

`const shapes: ShapeWithOverlay[] = [];` 바로 아래에 추가:

```typescript
const shapes: ShapeWithOverlay[] = [];
let selectedIndex: number | null = null;   // 추가
```

**Step 6: 하이라이트 유틸 함수 추가**

`disablePolygonClickable` 함수 위에 추가:

```typescript
// 하이라이트 스타일 적용
function applyHighlight(overlay: naver.maps.drawing.DrawingOverlay): void {
  if (overlay instanceof naver.maps.Polygon) {
    overlay.setOptions({ strokeColor: "#FF6B00", strokeWeight: 4 });
  }
}

// 기본 스타일 복원
function removeHighlight(overlay: naver.maps.drawing.DrawingOverlay): void {
  if (overlay instanceof naver.maps.Polygon) {
    overlay.setOptions({
      strokeColor: config.polygonOptions?.strokeColor ?? "#00a0e9",
      strokeWeight: config.polygonOptions?.strokeWeight ?? 3,
    });
  }
}
```

**Step 7: `drawing_added` 이벤트 핸들러 수정**

기존 `disableAllPolygonClickable()` 호출 대신, 새 오버레이를 클릭 가능하게 만들고 리스너를 등록한다.

기존 코드:
```typescript
shapes.push(item);
disableAllPolygonClickable();
```

변경 후:
```typescript
const newShapeIndex = shapes.length;
shapes.push(item);

// 클릭 가능하게 설정 + 클릭 리스너 등록
if (overlay instanceof naver.maps.Polygon) {
  overlay.setClickable(true);
  naver.maps.Event.addListener(overlay, "click", () => {
    // 드로잉 모드 중에는 클릭 무시
    if (currentDrawingMode !== null) return;

    // 이전 선택 해제
    if (selectedIndex !== null && shapes[selectedIndex]) {
      removeHighlight(shapes[selectedIndex].shape);
    }

    // 새 선택 적용
    selectedIndex = newShapeIndex;
    applyHighlight(overlay);

    callbacks?.onShapeSelected?.(
      newShapeIndex,
      item.layoutAngleDeg ?? null
    );
  });
}
```

**Step 8: `calculatePanelsForAllShapes` 함수를 per-shape 방식으로 교체**

기존 함수 전체를 아래로 교체한다:

```typescript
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
      polygonIndex: i,           // shape index로 remapping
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
```

**Step 9: `setShapeAngle` 구현 추가 및 return 객체에 포함**

`return` 블록에서 `clearPanels` 다음에 추가:

```typescript
setShapeAngle: (index: number, angle: number | null) => {
  if (index < 0 || index >= shapes.length) return;
  shapes[index].layoutAngleDeg = angle;
  const latestConfig = callbacks?.getPanelConfig?.() ?? initialPanelConfig;
  calculatePanelsForAllShapes(latestConfig);
},
```

**Step 10: TypeScript 에러 확인**

```bash
npx tsc --noEmit 2>&1 | head -50
```

Expected: `setupDrawingManager.ts` 에러 없음. 다른 파일의 `setShapeAngle` 미구현 에러는 다음 Task에서 해결한다.

**Step 11: Commit**

```bash
git add src/features/map/lib/drawing/setupDrawingManager.ts
git commit -m "feat: setupDrawingManager에 per-shape 각도 조절 및 하이라이트 추가"
```

---

### Task 3: `useDrawingManager.ts` — `onShapeSelected` 옵션 및 `setShapeAngle` 노출

**Files:**
- Modify: `src/features/map/lib/hooks/useDrawingManager.ts`

**Step 1: `UseDrawingManagerOptions`에 `onShapeSelected` 추가**

```typescript
interface UseDrawingManagerOptions {
  // ... 기존 필드들 ...
  readonly onStateChanged?: (canUndo: boolean, canRedo: boolean) => void;
  readonly onShapeSelected?: (index: number, angle: number | null) => void; // 추가
}
```

**Step 2: 함수 파라미터 destructuring에 `onShapeSelected` 추가**

```typescript
export function useDrawingManager({
  map,
  // ...기존...
  onStateChanged,
  onShapeSelected,  // 추가
}: UseDrawingManagerOptions) {
```

**Step 3: `onShapeSelectedRef` ref 추가**

기존 refs 블록 아래에 추가:

```typescript
const onShapeSelectedRef = useRef(onShapeSelected);
```

그리고 `useEffect(() => { ... })` (항상 실행되는 ref 업데이트 effect)에 포함:

```typescript
useEffect(() => {
  panelConfigRef.current = panelConfig;
  onDrawingEndedRef.current = onDrawingEnded;
  onDrawingModeChangedRef.current = onDrawingModeChanged;
  onPanelsCalculatedRef.current = onPanelsCalculated;
  onStateChangedRef.current = onStateChanged;
  onShapeSelectedRef.current = onShapeSelected;  // 추가
});
```

**Step 4: `setupDrawingManager` 호출 시 `onShapeSelected` callbacks에 전달**

기존 callbacks 블록에 추가:

```typescript
{
  onPanelsCalculated: (...args) =>
    onPanelsCalculatedRef.current?.(...args),
  onStateChanged: (...args) => onStateChangedRef.current?.(...args),
  getPanelConfig: () => panelConfigRef.current,
  onShapeSelected: (...args) => onShapeSelectedRef.current?.(...args), // 추가
}
```

**Step 5: return 값에 `setShapeAngle` 추가**

```typescript
return {
  drawingManagerRef,
  isDrawingRef,
  toggleDrawingMode,
  clearAll,
  stopDrawing,
  updatePanelConfig,
  setShapeAngle: (index: number, angle: number | null) => {  // 추가
    drawingManagerRef.current?.setShapeAngle(index, angle);
  },
};
```

**Step 6: TypeScript 에러 확인**

```bash
npx tsc --noEmit 2>&1 | head -50
```

**Step 7: Commit**

```bash
git add src/features/map/lib/hooks/useDrawingManager.ts
git commit -m "feat: useDrawingManager에 onShapeSelected 옵션 및 setShapeAngle 노출"
```

---

### Task 4: `MapControl.tsx` — 기존 `layoutAngleDeg` 제거 및 per-shape 연결

**Files:**
- Modify: `src/features/map/ui/MapControl.tsx`

**Step 1: `MapTypeControlProps`에서 `layoutAngleDeg` 제거, `onShapeSelected` 추가**

```typescript
interface MapTypeControlProps {
  readonly map: naver.maps.Map | null;
  className?: string;
  readonly enableAreaCalculation?: boolean;
  readonly enablePanelLayout?: boolean;
  readonly panelConfig?: {
    readonly widthMm: number;
    readonly heightMm: number;
    readonly gapMm?: number;
    readonly rowGapMm?: number;
  };
  // layoutAngleDeg 제거
  readonly onShapeSelected?: (index: number, angle: number | null) => void; // 추가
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
}
```

**Step 2: 함수 파라미터 destructuring 수정**

```typescript
export function MapControl({
  map,
  className = "",
  enableAreaCalculation = false,
  enablePanelLayout = false,
  panelConfig,
  // layoutAngleDeg 제거
  onShapeSelected,  // 추가
  onPanelsCalculated,
  onDrawingCompleted,
  onDrawingCleared,
  onMapTypeChanged,
}: MapTypeControlProps) {
```

**Step 3: store에서 `selectedShapeIndex`, `selectedShapeAngle` 구독 추가**

컴포넌트 함수 상단(useState 선언 아래)에 추가:

```typescript
import { useEstimateStore } from "@src/entities";

// ...컴포넌트 내부...
const selectedShapeIndex = useEstimateStore(state => state.selectedShapeIndex);
const selectedShapeAngle = useEstimateStore(state => state.selectedShapeAngle);
```

**Step 4: `useDrawingManager`에서 `setShapeAngle` destructuring 추가**

```typescript
const {
  drawingManagerRef,
  isDrawingRef,
  toggleDrawingMode,
  clearAll,
  updatePanelConfig,
  setShapeAngle,  // 추가
} = useDrawingManager({
  map,
  enableAreaCalculation,
  enablePanelLayout,
  panelConfig,
  onDrawingEnded: handleDrawingEnded,
  onDrawingModeChanged: handleDrawingModeChanged,
  onPanelsCalculated: handlePanelsCalculated,
  onShapeSelected,  // 추가
});
```

**Step 5: 기존 `layoutAngleDeg` useEffect 제거**

아래 useEffect 전체 삭제:

```typescript
// 삭제 대상
useEffect(() => {
  if (!enablePanelLayout) return;

  const currentPanelConfig = panelConfig ?? {
    widthMm: 1000,
    heightMm: 2000,
    gapMm: 10,
    rowGapMm: 1200,
  };

  updatePanelConfig({
    ...currentPanelConfig,
    layoutAngleDeg: layoutAngleDeg ?? undefined,
  });
}, [layoutAngleDeg, enablePanelLayout, panelConfig, updatePanelConfig]);
```

**Step 6: `selectedShapeAngle` 변경 시 `setShapeAngle` 호출 useEffect 추가**

삭제한 useEffect 자리에 추가:

```typescript
// selectedShapeAngle 변경 시 해당 shape 재계산
useEffect(() => {
  if (selectedShapeIndex === null) return;
  setShapeAngle(selectedShapeIndex, selectedShapeAngle);
}, [selectedShapeAngle, selectedShapeIndex, setShapeAngle]);
```

**Step 7: TypeScript 에러 확인**

```bash
npx tsc --noEmit 2>&1 | head -30
```

**Step 8: Commit**

```bash
git add src/features/map/ui/MapControl.tsx
git commit -m "feat: MapControl에서 layoutAngleDeg 제거, per-shape setShapeAngle 연결"
```

---

### Task 5: `Map.tsx` — `layoutAngleDeg` 제거, `onShapeSelected` 핸들러 추가

**Files:**
- Modify: `src/widgets/map/ui/Map.tsx`

**Step 1: store에서 `layoutAngleDeg` 구독 제거, `selectedShapeIndex`/`setSelectedShapeIndex`/`setSelectedShapeAngle` 추가**

```typescript
// 제거
const layoutAngleDeg = useEstimateStore(state => state.layoutAngleDeg);

// 추가
const setSelectedShapeIndex = useEstimateStore(
  state => state.setSelectedShapeIndex
);
const setSelectedShapeAngle = useEstimateStore(
  state => state.setSelectedShapeAngle
);
```

**Step 2: `onShapeSelected` 핸들러 추가**

`handlePanelsCalculated` 아래에 추가:

```typescript
const handleShapeSelected = useCallback(
  (index: number, angle: number | null) => {
    setSelectedShapeIndex(index);
    setSelectedShapeAngle(angle);
  },
  [setSelectedShapeIndex, setSelectedShapeAngle]
);
```

**Step 3: `MapControl`에서 `layoutAngleDeg` prop 제거, `onShapeSelected` 추가**

```tsx
<MapControl
  map={mapInstance}
  enableAreaCalculation={true}
  enablePanelLayout={true}
  // layoutAngleDeg={layoutAngleDeg}  제거
  onShapeSelected={handleShapeSelected}  // 추가
  onPanelsCalculated={handlePanelsCalculated}
  onDrawingCompleted={handleDrawingCompleted}
  onDrawingCleared={handleDrawingCleared}
  onMapTypeChanged={setMapType}
  className="absolute top-3 right-3"
/>
```

**Step 4: TypeScript 에러 확인**

```bash
npx tsc --noEmit 2>&1 | head -30
```

Expected: 에러 없음 (또는 Step2DrawPolygon 관련 에러만 남음).

**Step 5: Commit**

```bash
git add src/widgets/map/ui/Map.tsx
git commit -m "feat: Map.tsx에 onShapeSelected 핸들러 추가, layoutAngleDeg 제거"
```

---

### Task 6: `Step2DrawPolygon.tsx` — per-shape 슬라이더 UI

**Files:**
- Modify: `src/features/estimate/ui/Step2DrawPolygon.tsx`

**Step 1: store 구독 변경**

```typescript
// 제거
const layoutAngleDegFromStore = useEstimateStore(state => state.layoutAngleDeg);
const [sliderValue, setSliderValue] = useState(layoutAngleDegFromStore ?? 0);
const setLayoutAngleDeg = useEstimateStore(state => state.setLayoutAngleDeg);

// 추가
const selectedShapeIndex = useEstimateStore(state => state.selectedShapeIndex);
const selectedShapeAngle = useEstimateStore(state => state.selectedShapeAngle);
const setSelectedShapeAngle = useEstimateStore(
  state => state.setSelectedShapeAngle
);
const [sliderValue, setSliderValue] = useState(selectedShapeAngle ?? 0);
```

**Step 2: `selectedShapeAngle` 변경 시 sliderValue 동기화 useEffect 추가**

`didShowRef` 사용하는 기존 useEffect 아래에 추가:

```typescript
// 선택된 shape가 바뀌면 슬라이더 값 동기화
useEffect(() => {
  setSliderValue(selectedShapeAngle ?? 0);
}, [selectedShapeAngle]);
```

**Step 3: 슬라이더 섹션 전체 교체**

기존 슬라이더 `<div>` 블록 전체를 아래로 교체:

```tsx
{/* 배치 방향 슬라이더 */}
<div className="px-[16px] py-[12px] flex flex-col gap-[12px]">
  {/* 선택 상태 표시 */}
  {selectedShapeIndex !== null ? (
    <div className="flex items-center justify-between">
      <span className="text-sm font-medium text-gray-700">
        선택된 구역: {selectedShapeIndex + 1}
      </span>
      <span className="text-sm font-mono text-blue-600">{sliderValue}°</span>
    </div>
  ) : (
    <div className="flex items-center gap-[6px]">
      <span className="text-sm text-gray-400">
        ℹ️ 구역을 클릭하면 방향을 조절할 수 있어요
      </span>
    </div>
  )}

  {/* 슬라이더 */}
  <div className="flex items-center gap-[8px]">
    <span className="text-xs text-gray-400">정남향 0°</span>
    <input
      type="range"
      min={0}
      max={180}
      step={1}
      value={sliderValue}
      disabled={selectedShapeIndex === null}
      onChange={e => setSliderValue(Number(e.target.value))}
      onPointerUp={e =>
        setSelectedShapeAngle(Number(e.currentTarget.value))
      }
      className="flex-1 accent-blue-600 disabled:opacity-40 disabled:cursor-not-allowed"
    />
    <span className="text-xs text-gray-400">180°</span>
  </div>

  {/* 패널 수 / kW 표시 (폴리곤 그린 후에만) */}
  {hasDrawnPolygon && totalPanels > 0 && (
    <div className="flex items-center justify-between rounded-[8px] bg-blue-50 px-[12px] py-[8px]">
      <span className="text-sm text-blue-700">
        총 <strong>{totalPanels.toLocaleString()}</strong> 패널
      </span>
      <span className="text-sm font-semibold text-blue-900">
        {calculateTotalCapacity(totalPanels)}
      </span>
    </div>
  )}
</div>
```

**Step 4: TypeScript 에러 확인**

```bash
npx tsc --noEmit 2>&1 | head -30
```

Expected: 에러 없음.

**Step 5: Commit**

```bash
git add src/features/estimate/ui/Step2DrawPolygon.tsx
git commit -m "feat: Step2DrawPolygon 슬라이더를 per-shape 방식으로 교체"
```

---

### Task 7: 통합 검증

**Step 1: TypeScript 전체 체크**

```bash
npx tsc --noEmit
```

Expected: 에러 0개.

**Step 2: 기존 테스트 실행**

```bash
npx vitest run
```

Expected: 기존 테스트 모두 통과. (419개 이상)

**Step 3: 빌드 확인**

```bash
npx vite build 2>&1 | tail -20
```

Expected: 에러 없이 빌드 완료.

**Step 4: 수동 동작 확인 체크리스트**

- [ ] 폴리곤을 1개 그린 후 클릭 → 주황색 테두리 + 슬라이더 활성화
- [ ] 슬라이더 드래그 후 손 떼면 해당 폴리곤만 패널 방향 변경
- [ ] 폴리곤을 2개 그린 후 각각 클릭 → 선택된 것만 하이라이트 (이전 선택 해제)
- [ ] 2개 폴리곤에 서로 다른 각도 적용 → 각각 독립적으로 방향 유지
- [ ] 미선택 상태 → 슬라이더 비활성화 + 안내 문구 표시
- [ ] 그리기 모드 중 폴리곤 클릭해도 선택 변경 안됨

**Step 5: 최종 Commit**

```bash
git add .
git commit -m "feat: 폴리곤별 패널 배치 방향 개별 조절 기능 구현 완료"
```
