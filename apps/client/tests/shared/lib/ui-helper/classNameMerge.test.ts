import { describe, it, expect } from "vitest";

import { cm } from "@src/shared";

describe("UI 헬퍼", () => {
  describe("cm 함수", () => {
    it("클래스 이름을 올바르게 병합해야 합니다", () => {
      expect(cm("class1", "class2")).toBe("class1 class2");
    });

    it("조건부 클래스를 올바르게 처리해야 합니다", () => {
      expect(cm("class1", false && "class2", "class3")).toBe("class1 class3");
    });

    it("undefined와 null 값을 올바르게 처리해야 합니다", () => {
      expect(cm("class1", undefined, null, "class2")).toBe("class1 class2");
    });

    it("빈 입력을 올바르게 처리해야 합니다", () => {
      expect(cm()).toBe("");
    });
  });
});
