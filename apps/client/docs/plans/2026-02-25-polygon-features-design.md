# 폴리곤 그리기 UX 개선 설계

**날짜:** 2026-02-25
**상태:** 승인됨

## 배경

현재 Step 2 패널 배치 화면에서 다음 3가지 UX 문제가 있다:
1. 그리기 방법 안내가 부족해 처음 사용자가 어떻게 그리는지 알기 어렵다
2. 잘못 그린 폴리곤을 개별로 삭제할 수 없고 전체 초기화만 가능하다
3. 폴리곤 삭제(전체/개별) 후에도 배치 방향 슬라이더가 초기화되지 않는다

## 요구사항

1. **그리기 방법 안내문**: Callout 아래 접이식 "사용 방법 보기" 섹션 (4단계)
2. **구역 목록 + 개별 삭제**: 사이드패널에 `구역 1 [45°] [✕]` 형태의 목록
3. **Undo/Redo**: 지도 우측 툴버튼에 ↺/↻ 추가
4. **슬라이더 초기화**: 폴리곤 삭제 시 `selectedShapeIndex = null` 자동 처리

## 데이터 모델

### Store (`useEstimateStore`) 추가

```typescript
// 구역 목록 표시용
shapeAngles: (number | null)[];         // 기본 []
setShapeAngles: (angles: (number | null)[]) => void;

// Step2DrawPolygon → MapControl 삭제 명령 채널
pendingRemoveShapeIndex: number | null;  // 기본 null
setPendingRemoveShapeIndex: (index: number | null) => void;
```

`initialState`에 `shapeAngles: []`, `pendingRemoveShapeIndex: null` 추가.
`resetStore` 시 자동 초기화.

## 아키텍처

### 데이터 흐름

```
[Step2DrawPolygon]
  ✕ 클릭
    → setPendingRemoveShapeIndex(i)
    → MapControl useEffect
      → removeShape(i)
      → onShapesChanged([...angles]) callback
        → setShapeAngles([...])         ← store 업데이트
        → setSelectedShapeIndex(null)   ← 슬라이더 초기화
        → setSelectedShapeAngle(null)

[Step2DrawPolygon]
  shapeAngles 구독 → 구역 목록 렌더링
```

### setupDrawingManager 변경

```typescript
// DrawingManagerControls에 추가
removeShape: (index: number) => void;

// DrawingManagerCallbacks에 추가
onShapesChanged?: (angles: (number | null)[]) => void;
```

`removeShape(index)` 동작:
1. `shapes[index]`의 패널 폴리곤 setMap(null)
2. 폴리곤 shape setMap(null)
3. `shapes.splice(index, 1)`
4. `selectedIndex` 재조정 (삭제된 것이면 null, 더 큰 인덱스면 -1)
5. 남은 shapes로 `calculatePanelsForAllShapes` 호출 (shapes가 0이면 totalPanels=0 콜백)
6. `onShapesChanged(shapes.map(s => s.layoutAngleDeg ?? null))` 호출

`drawing_added`, `drawing_removed`, `clear`, `setShapeAngle` 에서도 `onShapesChanged` 호출.

### useDrawingManager 변경

```typescript
// 반환에 추가
undo: () => void;
redo: () => void;
removeShape: (index: number) => void;
canUndo: boolean;
canRedo: boolean;
```

`enableUndoRedo: true`로 활성화.

`onStateChanged` 콜백 → `setCanUndo(canUndo)`, `setCanRedo(canRedo)` 로컬 state.

### MapControl 변경

```typescript
// props 추가
onShapesChanged?: (angles: (number | null)[]) => void;
```

새 useEffect:
```typescript
// pendingRemoveShapeIndex 처리
useEffect(() => {
  if (pendingRemoveShapeIndex === null) return;
  removeShape(pendingRemoveShapeIndex);
  setPendingRemoveShapeIndex(null);
}, [pendingRemoveShapeIndex, removeShape, setPendingRemoveShapeIndex]);
```

clearAll 시 추가:
```typescript
setSelectedShapeIndex(null);
setSelectedShapeAngle(null);
setShapeAngles([]);
```

↺/↻ ToolButton 추가 (canUndo/canRedo로 disabled 제어).

### Map.tsx 변경

```typescript
const handleShapesChanged = useCallback((angles: (number | null)[]) => {
  setShapeAngles(angles);
  // 삭제 후 선택 해제
  setSelectedShapeIndex(null);
  setSelectedShapeAngle(null);
}, [setShapeAngles, setSelectedShapeIndex, setSelectedShapeAngle]);
```

MapControl에 `onShapesChanged={handleShapesChanged}` 전달.

### Step2DrawPolygon UI

```
[정보 Callout: 그리기 도구를 이용해 패널을 그려주세요.]

▸ 사용 방법 보기
──────────────────────────────
1. 우측 그리기(✏) 버튼 클릭
2. 지도에서 클릭하며 경계선 그리기
3. 마지막 점에서 더블클릭으로 완성
4. 구역 클릭으로 배치 방향 조절 가능
──────────────────────────────

구역 목록 (hasDrawnPolygon && shapeAngles.length > 0 일 때)
──────────────────────────────
구역 1  45°   [✕]
구역 2  0°    [✕]
구역 3  자동   [✕]

[배치 방향 슬라이더 — 기존]
[패널 수 / kW 표시 — 기존]
[고급 설정 섹션 — 기존]
```

구역 목록에서 클릭하면 해당 구역 선택(selectedShapeIndex 업데이트)도 가능하면 좋지만 선택 사항.

## 엣지 케이스

- **구역 삭제 후 인덱스 재조정**: 삭제 시 무조건 선택 해제 (`selectedShapeIndex = null`)
- **Undo 후 동기화**: `drawing_added`/`clear`에서 `onShapesChanged` 호출 → shapeAngles 자동 갱신. Undo/Redo는 히스토리 매니저 내부에서 처리되므로 별도 onShapesChanged 콜백 필요.
- **Undo 후 selectedIndex**: undo/redo 실행 후에도 선택 해제
- **마지막 구역 삭제**: `shapeAngles = []`, `hasDrawnPolygon = false`, 패널 카운트 0

## 아이콘

`src/features/map/ui/` 에 `IconUndo.tsx`, `IconRedo.tsx` 추가 (기존 `IconDraw.tsx` 패턴과 동일한 SVG 컴포넌트).

## 변경 파일 목록

1. `src/features/map/lib/drawing/setupDrawingManager.ts`
2. `src/features/map/lib/hooks/useDrawingManager.ts`
3. `src/entities/estimate/model/useEstimateStore.ts`
4. `src/features/map/ui/MapControl.tsx`
5. `src/widgets/map/ui/Map.tsx`
6. `src/features/estimate/ui/Step2DrawPolygon.tsx`
7. `src/features/map/ui/IconUndo.tsx` (신규)
8. `src/features/map/ui/IconRedo.tsx` (신규)
9. `src/features/map/ui/index.ts` (아이콘 re-export 추가)
