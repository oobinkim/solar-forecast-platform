import { describe, expect, it } from "vitest";
import {
  DEFAULT_LANGUAGE,
  DEFAULT_NAMESPACE,
  INTERPOLATION_CONFIG,
  LANGUAGES,
  SUPPORTED_LANGUAGES,
} from "@src/shared";

describe("i18n constants", () => {
  it("지원 언어는 ko와 en이다", () => {
    expect(SUPPORTED_LANGUAGES).toEqual(["ko", "en"]);
  });

  it("기본 언어는 ko이다", () => {
    expect(DEFAULT_LANGUAGE).toBe("ko");
  });

  it("기본 namespace는 common이다", () => {
    expect(DEFAULT_NAMESPACE).toBe("common");
  });

  it("LANGUAGES 배열에 올바른 언어 정보가 있다", () => {
    expect(LANGUAGES).toHaveLength(2);
    expect(LANGUAGES[0]).toEqual({ code: "ko", name: "한국어" });
    expect(LANGUAGES[1]).toEqual({ code: "en", name: "English" });
  });

  it("INTERPOLATION_CONFIG는 %{} 구문을 사용한다", () => {
    expect(INTERPOLATION_CONFIG.prefix).toBe("%{");
    expect(INTERPOLATION_CONFIG.suffix).toBe("}");
  });
});
