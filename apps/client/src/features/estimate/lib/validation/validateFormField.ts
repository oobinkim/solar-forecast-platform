import { EMAIL_REGEX } from "../../model";

export interface ValidationResult {
  isValid: boolean;
  invalidKey?: string;
}

export const validateRequiredField = (
  value: string | number | boolean | null | undefined,
  fieldKey: string
): ValidationResult => {
  if (!value && value !== 0 && value !== false) {
    return { isValid: false, invalidKey: fieldKey };
  }
  return { isValid: true };
};

export const validateEmail = (
  email: string | undefined,
  fieldKey: string
): ValidationResult => {
  const trimmedEmail = email?.trim();
  const isValidEmail = !!trimmedEmail && EMAIL_REGEX.test(trimmedEmail);

  if (!isValidEmail) {
    return { isValid: false, invalidKey: fieldKey };
  }
  return { isValid: true };
};

export const validateNumber = (
  value: number | null | undefined,
  fieldKey: string
): ValidationResult => {
  if (value === null || value === undefined) {
    return { isValid: false, invalidKey: fieldKey };
  }
  return { isValid: true };
};

export const validateBoolean = (
  value: boolean | undefined,
  fieldKey: string,
  expectedValue: boolean = true
): ValidationResult => {
  if (value !== expectedValue) {
    return { isValid: false, invalidKey: fieldKey };
  }
  return { isValid: true };
};
