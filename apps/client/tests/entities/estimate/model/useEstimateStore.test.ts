import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { useEstimateStore } from "@src/entities";

describe("useEstimateStore", () => {
  beforeEach(() => {
    useEstimateStore.getState().resetStore();
  });

  afterEach(() => {
    useEstimateStore.getState().resetStore();
  });

  it("초기 currentStep은 1이다", () => {
    expect(useEstimateStore.getState().currentStep).toBe(1);
  });

  it("setCurrentStep으로 스탭을 변경한다", () => {
    useEstimateStore.getState().setCurrentStep(2);
    expect(useEstimateStore.getState().currentStep).toBe(2);
  });

  it("nextStep은 currentStep을 1 증가시킨다", () => {
    useEstimateStore.getState().nextStep();
    expect(useEstimateStore.getState().currentStep).toBe(2);
    useEstimateStore.getState().nextStep();
    expect(useEstimateStore.getState().currentStep).toBe(3);
  });

  it("previousStep은 currentStep을 1 감소시키며, 1 미만으로 내려가지 않는다", () => {
    useEstimateStore.getState().previousStep();
    expect(useEstimateStore.getState().currentStep).toBe(1);
    useEstimateStore.getState().setCurrentStep(3);
    useEstimateStore.getState().previousStep();
    expect(useEstimateStore.getState().currentStep).toBe(2);
    useEstimateStore.getState().previousStep();
    expect(useEstimateStore.getState().currentStep).toBe(1);
  });

  it("resetStore는 initialState로 되돌린다", () => {
    useEstimateStore.getState().setCurrentStep(3);
    useEstimateStore.getState().setLocationSearchText("검색");
    useEstimateStore.getState().resetStore();
    expect(useEstimateStore.getState().currentStep).toBe(1);
    expect(useEstimateStore.getState().locationSearchText).toBe("");
  });

  it("setMapType, setUserType, setLocationSearchText 등 액션이 상태를 반영한다", () => {
    useEstimateStore.getState().setMapType("satellite");
    expect(useEstimateStore.getState().mapType).toBe("satellite");

    useEstimateStore.getState().setUserType("individual");
    expect(useEstimateStore.getState().userType).toBe("individual");

    useEstimateStore.getState().setLocationSearchText("서울");
    expect(useEstimateStore.getState().locationSearchText).toBe("서울");
  });
});
