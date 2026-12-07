import { describe, expect, it } from "vitest";

import {
  validateBoolean,
  validateEmail,
  validateNumber,
  validateRequiredField,
} from "@src/features";

describe("validateFormField", () => {
  describe("validateRequiredField", () => {
    it("빈 문자열, null, undefined는 invalid를 반환한다", () => {
      expect(validateRequiredField("", "key")).toEqual({
        isValid: false,
        invalidKey: "key",
      });
      expect(validateRequiredField(null, "key")).toEqual({
        isValid: false,
        invalidKey: "key",
      });
      expect(validateRequiredField(undefined, "key")).toEqual({
        isValid: false,
        invalidKey: "key",
      });
    });

    it("0, false, 비어 있지 않은 문자열은 valid를 반환한다", () => {
      expect(validateRequiredField(0, "key")).toEqual({ isValid: true });
      expect(validateRequiredField(false, "key")).toEqual({ isValid: true });
      expect(validateRequiredField("a", "key")).toEqual({ isValid: true });
      expect(validateRequiredField("x", "key")).toEqual({ isValid: true });
    });
  });

  describe("validateEmail", () => {
    it("올바른 이메일 형식은 valid를 반환한다", () => {
      expect(validateEmail("a@b.co", "key")).toEqual({ isValid: true });
    });

    it("undefined는 invalid를 반환한다", () => {
      expect(validateEmail(undefined, "key")).toEqual({
        isValid: false,
        invalidKey: "key",
      });
    });

    it("trim 후 빈 문자열이면 invalid를 반환한다", () => {
      expect(validateEmail("", "key")).toEqual({
        isValid: false,
        invalidKey: "key",
      });
      expect(validateEmail("  ", "key")).toEqual({
        isValid: false,
        invalidKey: "key",
      });
    });

    it("잘못된 이메일 형식은 invalid를 반환한다", () => {
      expect(validateEmail("invalid", "key")).toEqual({
        isValid: false,
        invalidKey: "key",
      });
      expect(validateEmail("bad", "key")).toEqual({
        isValid: false,
        invalidKey: "key",
      });
    });
  });

  describe("validateNumber", () => {
    it("null과 undefined는 invalid를 반환한다", () => {
      expect(validateNumber(null, "key")).toEqual({
        isValid: false,
        invalidKey: "key",
      });
      expect(validateNumber(undefined, "key")).toEqual({
        isValid: false,
        invalidKey: "key",
      });
    });

    it("0과 음수는 valid를 반환한다", () => {
      expect(validateNumber(0, "key")).toEqual({ isValid: true });
      expect(validateNumber(-1, "key")).toEqual({ isValid: true });
    });
  });

  describe("validateBoolean", () => {
    it("expectedValue 기본 true일 때 value가 true면 valid를 반환한다", () => {
      expect(validateBoolean(true, "key")).toEqual({ isValid: true });
    });

    it("expectedValue 기본 true일 때 value가 false 또는 undefined면 invalid를 반환한다", () => {
      expect(validateBoolean(false, "key")).toEqual({
        isValid: false,
        invalidKey: "key",
      });
      expect(validateBoolean(undefined, "key")).toEqual({
        isValid: false,
        invalidKey: "key",
      });
    });

    it("expectedValue를 false로 주면 value가 false일 때 valid를 반환한다", () => {
      expect(validateBoolean(false, "key", false)).toEqual({ isValid: true });
    });

    it("expectedValue를 false로 주면 value가 true일 때 invalid를 반환한다", () => {
      expect(validateBoolean(true, "key", false)).toEqual({
        isValid: false,
        invalidKey: "key",
      });
    });
  });
});
