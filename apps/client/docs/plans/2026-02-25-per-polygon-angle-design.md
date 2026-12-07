# 폴리곤별 패널 배치 방향 개별 조절 기능 설계

**날짜:** 2026-02-25
**상태:** 승인됨

## 배경

기존 `layoutAngleDeg` 기능은 모든 폴리곤에 동일한 각도를 적용한다. 여러 구역을 그릴 때 구역마다 지형/사업 조건이 달라 개별 각도 설정이 필요하다.

## 요구사항

- 지도에서 폴리곤 클릭 → 하이라이트 + 슬라이더 활성화
- 슬라이더가 선택된 폴리곤의 배치 방향(0°~180°)만 제어
- 선택 없음 → 슬라이더 비활성화 + 안내 문구
- 신규 폴리곤 초기값: null (자동, 긴 변 기준)
- 기존 전역 layoutAngleDeg 대체 (per-shape 방식으로 완전 전환)

## 아키텍처 (방안 A)

### 클릭 선택 흐름

```
사용자 폴리곤 클릭
  → setupDrawingManager 클릭 이벤트 감지
  → 이전 선택 해제(스타일 복원) + 새 선택 하이라이트
  → onShapeSelected(index, currentAngle) 콜백
  → useDrawingManager → MapControl → Map.tsx
  → store: setSelectedShapeIndex(index), setSelectedShapeAngle(angle)
  → Step2DrawPolygon 슬라이더 활성화 + 각도 표시
```

### 각도 변경 흐름

```
슬라이더 onPointerUp(angle)
  → store.setSelectedShapeAngle(angle)
  → MapControl useEffect 감지
  → drawingManager.setShapeAngle(selectedShapeIndex, angle)
  → setupDrawingManager: shapes[index].layoutAngleDeg = angle
  → 해당 shape만 재계산
  → onPanelsCalculated(totalPanels, layoutResult) 콜백
  → store totalPanels 업데이트 → Step2 표시 갱신
```

### per-shape 계산 방식

`calculatePanelsForAllShapes`에서 각 shape의 `layoutAngleDeg`를 개별 `PanelConfig`에 주입:

```typescript
// 변경 전: 모든 shape에 동일 config
const layout = calculatePanelLayout(polygons, panelConfig);

// 변경 후: shape별 config 적용
// 각 폴리곤을 개별 calculatePanelLayoutForPolygon으로 호출 후 결과 병합
polygons.forEach((rings, polyIdx) => {
  const shapeIdx = polygonIndexToShapeIndex.get(polyIdx);
  const shapeAngle = shapes[shapeIdx]?.layoutAngleDeg;
  const shapeConfig = { ...panelConfig, layoutAngleDeg: shapeAngle ?? undefined };
  const result = calculatePanelLayoutForPolygon(rings, shapeConfig, polyIdx);
  // 결과 수집 후 병합
});
```

## 변경 파일 목록

### 1. `src/features/map/lib/drawing/setupDrawingManager.ts`

- `ShapeWithOverlay`에 `layoutAngleDeg?: number | null` 추가
- `selectedIndex: number | null` 로컬 상태 추가
- `drawing_added` 시 `overlay.setClickable(true)` + 클릭 리스너 등록
- 클릭 리스너: 이전 선택 해제(스타일 복원) → 새 선택 하이라이트 → `onShapeSelected` 콜백
- `calculatePanelsForAllShapes`: per-shape config 주입 방식으로 변경
- `setShapeAngle(index, angle)` 신규 메서드 추가 → `shapes[index].layoutAngleDeg` 업데이트 → 재계산
- `DrawingManagerControls`에 `setShapeAngle` 추가

### 2. `src/features/map/lib/hooks/useDrawingManager.ts`

- `UseDrawingManagerOptions`에 `onShapeSelected?: (index: number, angle: number | null) => void` 추가
- 반환값에 `setShapeAngle` 노출

### 3. `src/features/map/ui/MapControl.tsx`

- `MapTypeControlProps`에 `onShapeSelected` prop 추가
- `useDrawingManager`에서 `setShapeAngle` destructuring
- `selectedShapeIndex`, `selectedShapeAngle` store 구독
- `selectedShapeAngle` 변경 시 `setShapeAngle(selectedShapeIndex, angle)` 호출 useEffect 추가
- **기존** `layoutAngleDeg` prop + useEffect 제거

### 4. `src/widgets/map/ui/Map.tsx`

- `onShapeSelected` 핸들러 추가 → `store.setSelectedShapeIndex` + `store.setSelectedShapeAngle` 호출
- `MapControl`에 `onShapeSelected` prop 전달
- **기존** `layoutAngleDeg` store 구독 + prop 제거

### 5. `src/entities/estimate/model/useEstimateStore.ts`

- **제거**: `layoutAngleDeg: number | null`, `setLayoutAngleDeg`
- **추가**: `selectedShapeIndex: number | null`, `selectedShapeAngle: number | null`
- **추가**: `setSelectedShapeIndex`, `setSelectedShapeAngle` 액션

### 6. `src/features/estimate/ui/Step2DrawPolygon.tsx`

- **제거**: 기존 전역 `layoutAngleDeg` 슬라이더 로직
- **추가**: `selectedShapeIndex`, `selectedShapeAngle` store 구독
- 선택 없음 → 슬라이더 `disabled` + "구역을 클릭하면 방향을 조절할 수 있어요" 안내
- 선택 있음 → "선택된 구역: N" 레이블 + 슬라이더 활성화 + 각도 표시
- 이 구역 패널 수는 `totalPanels`로 대체 (per-shape 패널 수는 추후 확장)

## UI 상태 다이어그램

```
[미선택 상태]
  ℹ️ 구역을 클릭하면 방향을 조절할 수 있어요
  [슬라이더 disabled] --°
  합계: N판널 | X.XX kW

[구역 선택 후]
  선택된 구역: 2
  [슬라이더 enabled] 45°
  합계: N판널 | X.XX kW
```

## 하이라이트 스타일

- 기본: `strokeColor: "#00a0e9"`, `strokeWeight: 3`
- 선택됨: `strokeColor: "#FF6B00"`, `strokeWeight: 4`
- 선택 해제 시 원래 스타일 복원

## 기존 전역 layoutAngleDeg와의 관계

기존 `layoutAngleDeg` store 상태 및 관련 코드를 완전히 제거하고 per-shape 방식으로 대체한다. `calculatePanelLayout` 함수 시그니처는 유지하되, `calculatePanelsForAllShapes` 내부에서 per-shape config를 조합해서 호출한다.
