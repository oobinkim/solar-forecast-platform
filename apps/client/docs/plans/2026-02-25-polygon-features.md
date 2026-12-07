# 폴리곤 그리기 UX 개선 구현 계획

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Step 2 패널 배치 화면에 (1) 접이식 그리기 방법 안내문, (2) 구역별 개별 삭제 목록, (3) Undo/Redo 툴버튼, (4) 삭제 시 슬라이더 자동 초기화를 추가한다.

**Architecture:** `useEstimateStore`에 `pendingRemoveShapeIndex`(삭제 명령 채널)와 `shapeAngles`(구역 각도 목록)를 추가하고, `setupDrawingManager`에 `removeShape` 메서드와 `onShapesChanged` 콜백을 추가한다. historyManager undo/redo는 이미 구현되어 있으며, hook과 UI에서 노출만 추가한다.

**Tech Stack:** React 18, TypeScript, Zustand devtools, Naver Maps Drawing API, @solarteq/design-system ToolButton

---

## 설계 문서

`docs/plans/2026-02-25-polygon-features-design.md` 참조 (커밋 `811fa64`)

---

## Task 1: setupDrawingManager — removeShape + onShapesChanged

**Files:**
- Modify: `src/features/map/lib/drawing/setupDrawingManager.ts`

### 현재 상태 파악

- `DrawingManagerControls`: `manager, undo, redo, clear, getShapes, calculatePanels, clearPanels, setShapeAngle`
- `DrawingManagerCallbacks`: `onShapeAdded, onStateChanged, onPanelsCalculated, getPanelConfig, onShapeSelected`
- `undo`/`redo` 컨트롤은 historyManager를 호출하지만, `shapes` 배열을 동기화하지 않음

### Step 1: DrawingManagerControls에 removeShape 추가

`DrawingManagerControls` 인터페이스의 `setShapeAngle` 뒤에 추가:

```typescript
readonly removeShape: (index: number) => void;
```

### Step 2: DrawingManagerCallbacks에 onShapesChanged 추가

```typescript
readonly onShapesChanged?: (angles: (number | null)[]) => void;
```

### Step 3: drawing_added 이벤트에서 onShapesChanged 호출

`drawing_added` 이벤트 리스너에서 `historyManager.saveState([...shapes])` 호출 바로 뒤에 추가:

```typescript
callbacks?.onShapesChanged?.(shapes.map(s => s.layoutAngleDeg ?? null));
```

### Step 4: drawing_removed 이벤트에서 onShapesChanged 호출

`drawing_removed` 이벤트 리스너에서 `shapes.splice(index, 1)` 뒤에 추가:

```typescript
callbacks?.onShapesChanged?.(shapes.map(s => s.layoutAngleDeg ?? null));
```

### Step 5: clear 컨트롤에서 shapes 동기화 + onShapesChanged 호출

현재 `clear` 컨트롤:
```typescript
clear: () => {
  if (historyManager) {
    historyManager.clear();
  } else {
    shapes.forEach(removeItem);
    shapes.length = 0;
  }
},
```

변경 후:
```typescript
clear: () => {
  if (historyManager) {
    historyManager.clear();
    shapes.length = 0;  // historyManager가 items를 관리하므로 shapes도 동기화
  } else {
    shapes.forEach(removeItem);
    shapes.length = 0;
  }
  callbacks?.onShapesChanged?.([]);
},
```

### Step 6: setShapeAngle 컨트롤에서 onShapesChanged 호출

현재 `setShapeAngle` 컨트롤의 `calculatePanelsForAllShapes(latestConfig)` 호출 뒤에 추가:

```typescript
callbacks?.onShapesChanged?.(shapes.map(s => s.layoutAngleDeg ?? null));
```

### Step 7: undo/redo 컨트롤에서 shapes 동기화 + onShapesChanged 호출

현재 undo/redo는 historyManager만 호출하고 shapes 배열을 동기화하지 않음. 수정:

```typescript
undo: () => {
  if (historyManager) {
    historyManager.undo();
    // shapes 배열을 historyManager의 현재 상태와 동기화
    const current = historyManager.getCurrentState();
    shapes.length = 0;
    shapes.push(...current);
    callbacks?.onShapesChanged?.(shapes.map(s => s.layoutAngleDeg ?? null));
  }
},
redo: () => {
  if (historyManager) {
    historyManager.redo();
    const current = historyManager.getCurrentState();
    shapes.length = 0;
    shapes.push(...current);
    callbacks?.onShapesChanged?.(shapes.map(s => s.layoutAngleDeg ?? null));
  }
},
```

### Step 8: removeShape 구현체를 반환 객체에 추가

`setShapeAngle` 컨트롤 뒤에 추가:

```typescript
removeShape: (index: number) => {
  if (index < 0 || index >= shapes.length) return;
  const item = shapes[index];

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

  // 패널 재계산 (shapes가 남아있는 경우)
  if (shapes.length > 0) {
    const latestConfig = callbacks?.getPanelConfig?.() ?? initialPanelConfig;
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
```

### Step 9: TypeScript 빌드 확인

```bash
npx tsc --noEmit
```

Expected: 에러 없음

### Step 10: Commit

```bash
git add src/features/map/lib/drawing/setupDrawingManager.ts
git commit -m "feat: setupDrawingManager에 removeShape + onShapesChanged 추가"
```

---

## Task 2: useDrawingManager — undo/redo/removeShape/canUndo/canRedo 노출

**Files:**
- Modify: `src/features/map/lib/hooks/useDrawingManager.ts`

### 현재 상태 파악

- `UseDrawingManagerOptions`에 `enableUndoRedo`, `onStateChanged` 이미 있음
- 반환값: `{ drawingManagerRef, isDrawingRef, toggleDrawingMode, clearAll, stopDrawing, updatePanelConfig, setShapeAngle }`
- `undo`, `redo`, `canUndo`, `canRedo`, `removeShape`는 노출되지 않음

### Step 1: UseDrawingManagerOptions에 onShapesChanged 추가

기존 `onShapeSelected` 뒤에 추가:

```typescript
readonly onShapesChanged?: (angles: (number | null)[]) => void;
```

### Step 2: 함수 파라미터 구조 분해에 onShapesChanged 추가

```typescript
export function useDrawingManager({
  ...
  onShapeSelected,
  onShapesChanged,  // 추가
}: UseDrawingManagerOptions) {
```

### Step 3: onShapesChanged ref 추가

기존 ref들 뒤에 추가:

```typescript
const onShapesChangedRef = useRef(onShapesChanged);
```

기존 refs 업데이트 useEffect에 추가:

```typescript
onShapesChangedRef.current = onShapesChanged;
```

### Step 4: canUndo, canRedo 로컬 상태 추가

`import { useCallback, useEffect, useRef } from "react";` 를

```typescript
import { useCallback, useEffect, useRef, useState } from "react";
```

로 변경 후, `drawingManagerRef` 선언 뒤에 추가:

```typescript
const [canUndo, setCanUndo] = useState(false);
const [canRedo, setCanRedo] = useState(false);
```

### Step 5: setupDrawingManager 호출에 onShapesChanged + onStateChanged 내부 처리 추가

setupDrawingManager 콜백 객체를 다음과 같이 변경:

```typescript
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
```

### Step 6: undo, redo, removeShape useCallback 추가

`setShapeAngle` 뒤에 추가:

```typescript
const undo = useCallback(() => {
  drawingManagerRef.current?.undo();
}, []);

const redo = useCallback(() => {
  drawingManagerRef.current?.redo();
}, []);

const removeShape = useCallback((index: number) => {
  drawingManagerRef.current?.removeShape(index);
}, []);
```

### Step 7: 반환 객체에 새 값 추가

```typescript
return {
  drawingManagerRef,
  isDrawingRef,
  toggleDrawingMode,
  clearAll,
  stopDrawing,
  updatePanelConfig,
  setShapeAngle,
  undo,        // 추가
  redo,        // 추가
  removeShape, // 추가
  canUndo,     // 추가
  canRedo,     // 추가
};
```

### Step 8: TypeScript 빌드 확인

```bash
npx tsc --noEmit
```

### Step 9: Commit

```bash
git add src/features/map/lib/hooks/useDrawingManager.ts
git commit -m "feat: useDrawingManager에 undo/redo/removeShape/canUndo/canRedo 노출"
```

---

## Task 3: useEstimateStore — shapeAngles + pendingRemoveShapeIndex

**Files:**
- Modify: `src/entities/estimate/model/useEstimateStore.ts`

### Step 1: EstimateState에 두 필드 추가

`selectedShapeAngle` 뒤에 추가:

```typescript
/** 각 구역의 배치 방향 각도 목록 (store 표시용) */
shapeAngles: (number | null)[];
/** 삭제 대기 중인 구역 인덱스 (Step2 → MapControl 명령 채널) */
pendingRemoveShapeIndex: number | null;
```

### Step 2: EstimateActions에 두 액션 추가

`setSelectedShapeAngle` 뒤에 추가:

```typescript
/** 구역 각도 목록 설정 */
setShapeAngles: (angles: (number | null)[]) => void;
/** 삭제 대기 인덱스 설정 */
setPendingRemoveShapeIndex: (index: number | null) => void;
```

### Step 3: initialState에 기본값 추가

`selectedShapeAngle: null,` 뒤에 추가:

```typescript
shapeAngles: [],
pendingRemoveShapeIndex: null,
```

### Step 4: store 구현에 액션 추가

`setSelectedShapeAngle` 구현 뒤에 추가:

```typescript
setShapeAngles: (angles: (number | null)[]) => {
  set({ shapeAngles: angles }, false, "setShapeAngles");
},
setPendingRemoveShapeIndex: (index: number | null) => {
  set(
    { pendingRemoveShapeIndex: index },
    false,
    "setPendingRemoveShapeIndex"
  );
},
```

### Step 5: TypeScript 빌드 확인

```bash
npx tsc --noEmit
```

### Step 6: Commit

```bash
git add src/entities/estimate/model/useEstimateStore.ts
git commit -m "feat: useEstimateStore에 shapeAngles, pendingRemoveShapeIndex 추가"
```

---

## Task 4: IconUndo + IconRedo 컴포넌트 + index.ts re-export

**Files:**
- Create: `src/features/map/ui/IconUndo.tsx`
- Create: `src/features/map/ui/IconRedo.tsx`
- Modify: `src/features/map/ui/index.ts`

### 현재 패턴 참고

`IconDraw.tsx`:
```typescript
import { type SVGProps } from "react";
type Props = SVGProps<SVGSVGElement>;
export function IconDraw(props: Props) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" {...props}>
      <path d="..." fill="currentColor" />
    </svg>
  );
}
```

### Step 1: IconUndo.tsx 생성

```typescript
import { type SVGProps } from "react";

type Props = SVGProps<SVGSVGElement>;

export function IconUndo(props: Props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      {...props}
    >
      <path
        d="M9 3L4 8l5 5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4 8h10.5a5.5 5.5 0 0 1 0 11H11"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
```

### Step 2: IconRedo.tsx 생성

```typescript
import { type SVGProps } from "react";

type Props = SVGProps<SVGSVGElement>;

export function IconRedo(props: Props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      {...props}
    >
      <path
        d="M15 3l5 5-5 5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20 8H9.5a5.5 5.5 0 0 0 0 11H13"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
```

### Step 3: index.ts에 re-export 추가

```typescript
export * from "./IconUndo";
export * from "./IconRedo";
```

### Step 4: TypeScript 빌드 확인

```bash
npx tsc --noEmit
```

### Step 5: Commit

```bash
git add src/features/map/ui/IconUndo.tsx src/features/map/ui/IconRedo.tsx src/features/map/ui/index.ts
git commit -m "feat: IconUndo, IconRedo 아이콘 컴포넌트 추가"
```

---

## Task 5: MapControl — pendingRemoveShapeIndex useEffect + clearAll 강화 + Undo/Redo 버튼

**Files:**
- Modify: `src/features/map/ui/MapControl.tsx`

### 현재 상태 파악

- `useDrawingManager` 반환: `{ drawingManagerRef, isDrawingRef, toggleDrawingMode, clearAll, updatePanelConfig, setShapeAngle }`
- props: `onShapeSelected, onPanelsCalculated, onDrawingCompleted, onDrawingCleared, onMapTypeChanged`
- store에서 `selectedShapeIndex, selectedShapeAngle` 구독

### Step 1: MapTypeControlProps에 onShapesChanged 추가

`onMapTypeChanged` prop 뒤에 추가:

```typescript
readonly onShapesChanged?: (angles: (number | null)[]) => void;
```

### Step 2: 컴포넌트 파라미터 구조 분해에 onShapesChanged 추가

```typescript
export function MapControl({
  ...
  onMapTypeChanged,
  onShapesChanged,  // 추가
}: MapTypeControlProps) {
```

### Step 3: store에서 필요한 상태 추가 구독

기존 `selectedShapeIndex, selectedShapeAngle` 구독 뒤에 추가:

```typescript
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
```

### Step 4: useDrawingManager 호출에 enableUndoRedo + onShapesChanged 추가 및 반환값 확장

```typescript
const {
  drawingManagerRef,
  isDrawingRef,
  toggleDrawingMode,
  clearAll,
  updatePanelConfig,
  setShapeAngle,
  undo,       // 추가
  redo,       // 추가
  removeShape, // 추가
  canUndo,    // 추가
  canRedo,    // 추가
} = useDrawingManager({
  map,
  enableAreaCalculation,
  enablePanelLayout,
  enableUndoRedo: true,   // 추가
  panelConfig,
  onDrawingEnded: handleDrawingEnded,
  onDrawingModeChanged: handleDrawingModeChanged,
  onPanelsCalculated: handlePanelsCalculated,
  onShapeSelected,
  onShapesChanged,        // 추가
});
```

### Step 5: pendingRemoveShapeIndex 처리 useEffect 추가

기존 `selectedShapeAngle 변경 시` useEffect 뒤에 추가:

```typescript
// pendingRemoveShapeIndex 처리 (Step2DrawPolygon → MapControl 삭제 명령 채널)
useEffect(() => {
  if (pendingRemoveShapeIndex === null) return;
  removeShape(pendingRemoveShapeIndex);
  setPendingRemoveShapeIndex(null);
}, [pendingRemoveShapeIndex, removeShape, setPendingRemoveShapeIndex]);
```

### Step 6: clearAll 호출 시 store 상태 초기화

MapControl에는 두 곳에서 clearAll이 호출됨:

**1) 지도 타입 변경 시** (`changeMapType` useCallback):
```typescript
clearAll();
onDrawingCleared?.();
// 추가:
setSelectedShapeIndex(null);
setSelectedShapeAngle(null);
setShapeAngles([]);
```

**2) 리셋 버튼 클릭 시** (JSX ToolButton.Item onClick):
```typescript
clearAll();
setCurrentTool([]);
onDrawingCleared?.();
// 추가:
setSelectedShapeIndex(null);
setSelectedShapeAngle(null);
setShapeAngles([]);
```

### Step 7: Undo/Redo ToolButton.Item 추가

기존 ToolButton 안의 리셋 버튼 뒤에 추가:

```typescript
import { IconUndo, IconRedo } from ".";
```

JSX에서 리셋 `ToolButton.Item` 뒤에 추가:

```typescript
<ToolButton.Item disabled={!canUndo}>
  <ToolButton.Icon
    className="!flex items-center justify-center"
    onClick={() => {
      if (canUndo) undo();
    }}
  >
    <IconUndo className="text-font-primary group-active:text-white" />
  </ToolButton.Icon>
</ToolButton.Item>
<ToolButton.Item disabled={!canRedo}>
  <ToolButton.Icon
    className="!flex items-center justify-center"
    onClick={() => {
      if (canRedo) redo();
    }}
  >
    <IconRedo className="text-font-primary group-active:text-white" />
  </ToolButton.Icon>
</ToolButton.Item>
```

> **참고:** `ToolButton.Item`에 `disabled` prop이 지원되지 않으면 `opacity-40 pointer-events-none` className 조건부 적용으로 대체:
> ```typescript
> <ToolButton.Item>
>   <ToolButton.Icon
>     className={cm("!flex items-center justify-center", !canUndo && "opacity-40 pointer-events-none")}
>     onClick={() => { if (canUndo) undo(); }}
>   >
>     <IconUndo className="text-font-primary group-active:text-white" />
>   </ToolButton.Icon>
> </ToolButton.Item>
> ```

### Step 8: TypeScript 빌드 확인

```bash
npx tsc --noEmit
```

### Step 9: Commit

```bash
git add src/features/map/ui/MapControl.tsx
git commit -m "feat: MapControl에 개별 삭제 채널, Undo/Redo 버튼, clearAll 강화 추가"
```

---

## Task 6: Map.tsx — handleShapesChanged 콜백 + MapControl 전달

**Files:**
- Modify: `src/widgets/map/ui/Map.tsx`

### 현재 상태 파악

- store에서 `setSelectedShapeIndex, setSelectedShapeAngle` 이미 구독
- `handleShapeSelected` → store에 selectedShapeIndex, selectedShapeAngle 설정

### Step 1: store에서 필요한 setter 추가 구독

기존 `setSelectedShapeAngle` 구독 뒤에 추가:

```typescript
const setShapeAngles = useEstimateStore(state => state.setShapeAngles);
```

### Step 2: handleShapesChanged 콜백 추가

`handleShapeSelected` useCallback 뒤에 추가:

```typescript
const handleShapesChanged = useCallback(
  (angles: (number | null)[]) => {
    setShapeAngles(angles);
    setSelectedShapeIndex(null);
    setSelectedShapeAngle(null);
    // 마지막 구역 삭제 시: 그리기 결과도 초기화
    if (angles.length === 0) {
      setDrawnPolygons(undefined);
      setPanelLayoutFromDrawing(null);
      onDrawingCleared?.();
    }
  },
  [
    setShapeAngles,
    setSelectedShapeIndex,
    setSelectedShapeAngle,
    onDrawingCleared,
  ]
);
```

### Step 3: MapControl에 onShapesChanged 전달

JSX의 `<MapControl>` 컴포넌트에 prop 추가:

```typescript
onShapesChanged={handleShapesChanged}
```

### Step 4: TypeScript 빌드 확인

```bash
npx tsc --noEmit
```

### Step 5: Commit

```bash
git add src/widgets/map/ui/Map.tsx
git commit -m "feat: Map.tsx에 handleShapesChanged 추가 및 MapControl에 전달"
```

---

## Task 7: Step2DrawPolygon — 사용 방법 보기 + 구역 목록 UI

**Files:**
- Modify: `src/features/estimate/ui/Step2DrawPolygon.tsx`

### 현재 상태 파악

- 상단: Callout (그리기 도구 안내)
- 중단: 배치 방향 슬라이더 + 패널 수 표시 + 고급 설정
- 하단: 다음 버튼

### Step 1: store에서 필요한 상태 추가 구독

기존 `setSelectedShapeAngle` 뒤에 추가:

```typescript
const shapeAngles = useEstimateStore(state => state.shapeAngles);
const setPendingRemoveShapeIndex = useEstimateStore(
  state => state.setPendingRemoveShapeIndex
);
```

### Step 2: isHowToOpen 로컬 state 추가

기존 `isAdvancedOpen` state 뒤에 추가:

```typescript
const [isHowToOpen, setIsHowToOpen] = useState(false);
```

### Step 3: "사용 방법 보기" 접이식 섹션 추가

Callout 닫는 태그 `</Callout>` 바로 뒤에 추가:

```tsx
{/* 사용 방법 보기 접이식 섹션 */}
<div className="border-b border-gray-100 px-[16px] pb-[8px]">
  <button
    type="button"
    onClick={() => setIsHowToOpen(v => !v)}
    className="flex w-full items-center justify-between py-[8px] text-sm text-gray-500"
  >
    <span>{isHowToOpen ? "▾" : "▸"} 사용 방법 보기</span>
  </button>
  {isHowToOpen && (
    <ol className="mb-[8px] flex flex-col gap-[6px] rounded-[8px] bg-gray-50 px-[12px] py-[10px] text-sm text-gray-600">
      <li>1. 우측 그리기(✏) 버튼 클릭</li>
      <li>2. 지도에서 클릭하며 경계선 그리기</li>
      <li>3. 마지막 점에서 더블클릭으로 완성</li>
      <li>4. 구역 클릭으로 배치 방향 조절 가능</li>
    </ol>
  )}
</div>
```

### Step 4: 구역 목록 UI 추가

배치 방향 슬라이더 섹션 (`<div className="flex flex-col gap-[12px]...">`) 시작 태그 바로 안에, 선택 상태 표시 `div` 위에 추가:

```tsx
{/* 구역 목록 (폴리곤이 그려진 경우) */}
{hasDrawnPolygon && shapeAngles.length > 0 && (
  <div className="flex flex-col gap-[4px]">
    <span className="text-xs font-medium text-gray-500">구역 목록</span>
    <div className="flex flex-col gap-[2px]">
      {shapeAngles.map((angle, i) => (
        <div
          key={i}
          className="flex items-center justify-between rounded-[6px] bg-gray-50 px-[10px] py-[6px]"
        >
          <span className="text-sm text-gray-700">구역 {i + 1}</span>
          <div className="flex items-center gap-[8px]">
            <span className="font-mono text-xs text-gray-500">
              {angle !== null ? `${angle}°` : "자동"}
            </span>
            <button
              type="button"
              onClick={() => setPendingRemoveShapeIndex(i)}
              className="flex h-[20px] w-[20px] items-center justify-center rounded-full text-gray-400 hover:bg-red-50 hover:text-red-500"
              aria-label={`구역 ${i + 1} 삭제`}
            >
              ✕
            </button>
          </div>
        </div>
      ))}
    </div>
  </div>
)}
```

### Step 5: TypeScript 빌드 확인

```bash
npx tsc --noEmit
```

### Step 6: 동작 검증 체크리스트

브라우저에서 확인:
- [ ] Callout 아래 "▸ 사용 방법 보기" 버튼 렌더링
- [ ] 클릭 시 4단계 안내문 펼침/접힘
- [ ] 폴리곤 그리기 완료 후 구역 목록 표시
- [ ] 구역 ✕ 버튼 클릭 시 해당 구역 지도에서 삭제
- [ ] 구역 삭제 후 슬라이더 disabled (selectedShapeIndex=null)
- [ ] ↺/↻ 버튼 클릭 시 Undo/Redo 동작
- [ ] 리셋 버튼 클릭 시 구역 목록 비워짐
- [ ] 마지막 구역 삭제 시 "다음" 버튼 disabled

### Step 7: Commit

```bash
git add src/features/estimate/ui/Step2DrawPolygon.tsx
git commit -m "feat: Step2DrawPolygon에 사용 방법 보기 + 구역 목록 UI 추가"
```

---

## 완료 후 최종 확인

```bash
npx tsc --noEmit
npm run build
```

Expected: 빌드 성공, TypeScript 에러 없음.

## 변경 파일 요약

| 파일 | 변경 유형 |
|------|----------|
| `src/features/map/lib/drawing/setupDrawingManager.ts` | 수정 |
| `src/features/map/lib/hooks/useDrawingManager.ts` | 수정 |
| `src/entities/estimate/model/useEstimateStore.ts` | 수정 |
| `src/features/map/ui/IconUndo.tsx` | 신규 |
| `src/features/map/ui/IconRedo.tsx` | 신규 |
| `src/features/map/ui/index.ts` | 수정 |
| `src/features/map/ui/MapControl.tsx` | 수정 |
| `src/widgets/map/ui/Map.tsx` | 수정 |
| `src/features/estimate/ui/Step2DrawPolygon.tsx` | 수정 |
