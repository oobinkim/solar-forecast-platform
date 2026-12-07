import { create } from "zustand";
import { devtools } from "zustand/middleware";

import type { UserType, LocationResult } from "./type.d";
import type { PanelLayoutResult } from "@src/shared";
import type { RpsEstimateResult, RpsEstimateInput } from "@src/features/rps";

interface PanelLayoutSettings {
  rowGapMm: number; // 기본 4000 (4m)
  boundarySetbackM: number; // 기본 1m
  modulePaddingMm: number; // 기본 10mm
  maintenanceRowInterval: number; // 기본 0 (없음)
}

/**
 * Estimate Store State
 */
interface EstimateState {
  /** 현재 스탭 */
  currentStep: number;
  /** 위치 검색 텍스트 */
  locationSearchText: string;
  /** 사용자 타입 */
  userType: UserType;
  /** 위치 검색 결과 리스트 */
  locationResults: LocationResult[];
  /** 선택된 위치 */
  selectedLocation: LocationResult | null;
  /** 위치 검색 로딩 상태 */
  isLocationSearchLoading: boolean;
  /** 위치 검색을 한 번이라도 수행했는지 여부 */
  hasSearchedLocation: boolean;
  /** 사용자가 위치를 직접 선택했는지 여부 */
  hasUserSelected: boolean;
  /** 사용자가 폴리곤을 그리기 완료했는지 여부 */
  hasDrawnPolygon: boolean;
  /** 그려진 폴리곤 데이터 */
  drawnPolygon: naver.maps.LatLngObjectLiteral[][];
  /** 패널 레이아웃 계산 결과 */
  panelLayoutResult: PanelLayoutResult | null;
  /** 총 패널 개수 */
  totalPanels: number;
  /** 지도 타입 */
  mapType: "normal" | "satellite";
  /** 상세 주소 */
  detailedAddress: string;
  /** 우편번호 */
  zipCode: string;
  /** 선택된 도형 인덱스 (setupDrawingManager shapes 배열 기준). null이면 미선택 */
  selectedShapeIndex: number | null;
  /** 선택된 도형의 배치 방향 각도 (도). null이면 자동 */
  selectedShapeAngle: number | null;
  /** 각 구역의 배치 방향 각도 목록 (구역 목록 UI 표시용) */
  shapeAngles: (number | null)[];
  /** 삭제 대기 중인 구역 인덱스 (Step2DrawPolygon → MapControl 명령 채널) */
  pendingRemoveShapeIndex: number | null;
  /** 패널 배치 레이아웃 고급 설정 */
  panelLayoutSettings: PanelLayoutSettings;
  /** RPS 계산 결과 */
  rpsResult: RpsEstimateResult | null;
  /** RPS 입력값 */
  rpsInput: RpsEstimateInput | null;
}

/**
 * Estimate Store Actions
 */
interface EstimateActions {
  /** 스탭 설정 */
  setCurrentStep: (step: number) => void;
  /** 다음 스탭으로 이동 */
  nextStep: () => void;
  /** 이전 스탭으로 이동 */
  previousStep: () => void;
  /** 위치 검색 텍스트 설정 */
  setLocationSearchText: (text: string) => void;
  /** 사용자 타입 설정 */
  setUserType: (type: UserType) => void;
  /** 위치 검색 결과 설정 */
  setLocationResults: (results: LocationResult[]) => void;
  /** 위치 검색 결과 추가 */
  addLocationResult: (result: LocationResult) => void;
  /** 선택된 위치 설정 */
  setSelectedLocation: (location: LocationResult | null) => void;
  /** 위치 검색 로딩 상태 설정 */
  setIsLocationSearchLoading: (loading: boolean) => void;
  /** 위치 검색 수행 여부 설정 */
  setHasSearchedLocation: (searched: boolean) => void;
  /** 사용자 위치 선택 여부 설정 */
  setHasUserSelected: (selected: boolean) => void;
  /** 사용자가 폴리곤을 그리기 완료했는지 여부 */
  setHasDrawnPolygon: (drawn: boolean) => void;
  /** 그려진 폴리곤 데이터 설정 */
  setDrawnPolygon: (polygon: naver.maps.LatLngObjectLiteral[][]) => void;
  /** 패널 레이아웃 결과 설정 */
  setPanelLayoutResult: (result: PanelLayoutResult | null) => void;
  /** 총 패널 개수 설정 */
  setTotalPanels: (count: number) => void;
  /** 지도 타입 설정 */
  setMapType: (mapType: "normal" | "satellite") => void;
  /** 상세 주소 설정 */
  setDetailedAddress: (address: string) => void;
  /** 우편번호 설정 */
  setZipCode: (zipCode: string) => void;
  /** 선택된 도형 인덱스 설정 */
  setSelectedShapeIndex: (index: number | null) => void;
  /** 선택된 도형의 배치 방향 각도 설정 */
  setSelectedShapeAngle: (angle: number | null) => void;
  /** 구역 각도 목록 설정 */
  setShapeAngles: (angles: (number | null)[]) => void;
  /** 삭제 대기 인덱스 설정 */
  setPendingRemoveShapeIndex: (index: number | null) => void;
  /** 패널 배치 설정 부분 업데이트 */
  setPanelLayoutSettings: (partial: Partial<PanelLayoutSettings>) => void;
  /** RPS 계산 결과 설정 */
  setRpsResult: (result: RpsEstimateResult | null) => void;
  /** RPS 입력값 설정 */
  setRpsInput: (input: RpsEstimateInput | null) => void;
  /** 스토어 초기화 */
  resetStore: () => void;
}

/**
 * Estimate Store 초기 상태
 */
const initialState: EstimateState = {
  currentStep: 1,
  locationSearchText: "",
  userType: "corporation",
  locationResults: [],
  selectedLocation: null,
  isLocationSearchLoading: false,
  hasSearchedLocation: false,
  hasUserSelected: false,
  hasDrawnPolygon: false,
  drawnPolygon: [],
  panelLayoutResult: null,
  totalPanels: 0,
  mapType: "normal",
  detailedAddress: "",
  zipCode: "",
  selectedShapeIndex: null,
  selectedShapeAngle: null,
  shapeAngles: [],
  pendingRemoveShapeIndex: null,
  panelLayoutSettings: {
    rowGapMm: 1000, // 1.0m
    boundarySetbackM: 1.0, // 1.0m (백엔드와 동일)
    modulePaddingMm: 0, // 0mm (백엔드와 동일)
    maintenanceRowInterval: 0,
  },
  rpsResult: null,
  rpsInput: null,
};

/**
 * Estimate Store
 */
export const useEstimateStore = create<EstimateState & EstimateActions>()(
  devtools(
    (set, get) => ({
      ...initialState,

      setCurrentStep: (step: number) => {
        set({ currentStep: step }, false, "setCurrentStep");
      },

      nextStep: () => {
        const { currentStep } = get();
        set({ currentStep: currentStep + 1 }, false, "nextStep");
      },

      previousStep: () => {
        const { currentStep } = get();
        set(
          { currentStep: Math.max(1, currentStep - 1) },
          false,
          "previousStep"
        );
      },

      setLocationSearchText: (text: string) => {
        set({ locationSearchText: text }, false, "setLocationSearchText");
      },

      setUserType: (type: UserType) => {
        set({ userType: type }, false, "setUserType");
      },

      setLocationResults: (results: LocationResult[]) => {
        set({ locationResults: results }, false, "setLocationResults");
      },

      addLocationResult: (result: LocationResult) => {
        const { locationResults } = get();
        set(
          { locationResults: [...locationResults, result] },
          false,
          "addLocationResult"
        );
      },

      setSelectedLocation: (location: LocationResult | null) => {
        set(
          {
            selectedLocation: location,
            // 위치 선택 시 우편번호 자동 설정
            zipCode: location?.zipCode ?? "",
          },
          false,
          "setSelectedLocation"
        );
      },

      setIsLocationSearchLoading: (loading: boolean) => {
        set(
          { isLocationSearchLoading: loading },
          false,
          "setIsLocationSearchLoading"
        );
      },

      setHasSearchedLocation: (searched: boolean) => {
        set({ hasSearchedLocation: searched }, false, "setHasSearchedLocation");
      },

      setHasUserSelected: (selected: boolean) => {
        set({ hasUserSelected: selected }, false, "setHasUserSelected");
      },
      setHasDrawnPolygon: (drawn: boolean) => {
        set({ hasDrawnPolygon: drawn }, false, "setHasDrawnPolygon");
      },
      setDrawnPolygon: (polygon: naver.maps.LatLngObjectLiteral[][]) => {
        set({ drawnPolygon: polygon }, false, "setDrawnPolygon");
      },
      setPanelLayoutResult: (result: PanelLayoutResult | null) => {
        set({ panelLayoutResult: result }, false, "setPanelLayoutResult");
      },
      setTotalPanels: (count: number) => {
        set({ totalPanels: count }, false, "setTotalPanels");
      },
      setMapType: (mapType: "normal" | "satellite") => {
        set({ mapType }, false, "setMapType");
      },
      setDetailedAddress: (address: string) => {
        set({ detailedAddress: address }, false, "setDetailedAddress");
      },
      setZipCode: (zipCode: string) => {
        set({ zipCode }, false, "setZipCode");
      },
      setSelectedShapeIndex: (index: number | null) => {
        set({ selectedShapeIndex: index }, false, "setSelectedShapeIndex");
      },
      setSelectedShapeAngle: (angle: number | null) => {
        set({ selectedShapeAngle: angle }, false, "setSelectedShapeAngle");
      },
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
      setPanelLayoutSettings: (partial: Partial<PanelLayoutSettings>) => {
        set(
          state => ({
            panelLayoutSettings: { ...state.panelLayoutSettings, ...partial },
          }),
          false,
          "setPanelLayoutSettings"
        );
      },
      setRpsResult: (result: EstimateState["rpsResult"]) => {
        set({ rpsResult: result }, false, "setRpsResult");
      },
      setRpsInput: (input: EstimateState["rpsInput"]) => {
        set({ rpsInput: input }, false, "setRpsInput");
      },
      resetStore: () => {
        set(initialState, false, "resetStore");
      },
    }),
    {
      name: "estimate-store",
    }
  )
);

// 개발 환경에서 Store를 전역에 노출 (디버깅용)
if (typeof window !== "undefined" && import.meta.env.DEV) {
  (window as any).__ESTIMATE_STORE__ = useEstimateStore;
}
