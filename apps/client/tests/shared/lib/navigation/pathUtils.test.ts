import { describe, expect, it } from "vitest";

import {
  createLangPath,
  extractLangFromPath,
  removeLangFromPath,
} from "@src/shared";

describe("pathUtils", () => {
  describe("createLangPath", () => {
    describe("lang이 ko인 경우", () => {
      it("string to를 그대로 반환한다", () => {
        expect(createLangPath("/foo", "ko")).toBe("/foo");
        expect(createLangPath("foo", "ko")).toBe("foo");
      });

      it('"/"를 그대로 반환한다', () => {
        expect(createLangPath("/", "ko")).toBe("/");
      });

      it("Path 객체를 그대로 반환한다", () => {
        expect(createLangPath({ pathname: "/bar" }, "ko")).toEqual({
          pathname: "/bar",
        });
      });
    });

    describe("lang이 en인 경우", () => {
      it("string /foo를 /en/foo로 변환한다", () => {
        expect(createLangPath("/foo", "en")).toBe("/en/foo");
      });

      it("string foo를 /en/foo로 변환한다", () => {
        expect(createLangPath("foo", "en")).toBe("/en/foo");
      });

      it('string "/"를 /en으로 변환한다', () => {
        expect(createLangPath("/", "en")).toBe("/en");
      });

      it("Path 객체 pathname /bar를 /en/bar로 변환한다", () => {
        expect(createLangPath({ pathname: "/bar" }, "en")).toEqual({
          pathname: "/en/bar",
        });
      });

      it('Path 객체 pathname "/"를 /en으로 변환한다', () => {
        expect(createLangPath({ pathname: "/" }, "en")).toEqual({
          pathname: "/en",
        });
      });

      it("Path 객체 pathname이 /로 시작하지 않으면 /en/pathname으로 변환한다", () => {
        expect(createLangPath({ pathname: "x" }, "en")).toEqual({
          pathname: "/en/x",
        });
      });
    });

    it("to가 object이지만 pathname이 없으면 to를 그대로 반환한다", () => {
      const to = { search: "?a=1" };
      expect(createLangPath(to, "en")).toBe(to);
    });
  });

  describe("extractLangFromPath", () => {
    it("/en/estimate에서 en을 추출한다", () => {
      expect(extractLangFromPath("/en/estimate")).toBe("en");
    });

    it('"/"와 /estimate는 ko를 반환한다', () => {
      expect(extractLangFromPath("/")).toBe("ko");
      expect(extractLangFromPath("/estimate")).toBe("ko");
    });

    it("/ko/estimate에서 ko를 추출한다", () => {
      expect(extractLangFromPath("/ko/estimate")).toBe("ko");
    });
  });

  describe("removeLangFromPath", () => {
    it("/en/estimate에서 /estimate를 반환한다", () => {
      expect(removeLangFromPath("/en/estimate")).toBe("/estimate");
    });

    it("/en에서 /를 반환한다", () => {
      expect(removeLangFromPath("/en")).toBe("/");
    });

    it("언어 코드가 없으면 pathname을 그대로 반환한다", () => {
      expect(removeLangFromPath("/estimate")).toBe("/estimate");
    });
  });
});
