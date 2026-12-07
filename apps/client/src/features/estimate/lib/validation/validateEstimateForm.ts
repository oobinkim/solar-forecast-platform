import type {
  CorporationFormData,
  EstimateFormData,
  IndividualFormData,
} from "../../model";

import {
  type ValidationResult,
  validateNumber,
  validateRequiredField,
} from "./validateFormField";

const validateCommonFields = (
  data: EstimateFormData
): ValidationResult | null => {
  const checks = [
    () => validateRequiredField(data.so_inquiry_type, "so_inquiry_type"),
    () => validateRequiredField(data.so_user_address2, "so_user_address2"),
    () =>
      validateNumber(
        data.so_last_month_electricity_bill,
        "so_last_month_electricity_bill"
      ),
  ];

  for (const check of checks) {
    const result = check();
    if (!result.isValid) {
      return result;
    }
  }

  return null;
};

export const validateCorporationForm = (
  data: CorporationFormData
): ValidationResult => {
  const commonFieldsResult = validateCommonFields(data);
  if (commonFieldsResult) {
    return commonFieldsResult;
  }

  return { isValid: true };
};

export const validateIndividualForm = (
  data: IndividualFormData
): ValidationResult => {
  const commonFieldsResult = validateCommonFields(data);
  if (commonFieldsResult) {
    return commonFieldsResult;
  }

  return { isValid: true };
};

export const validateEstimateForm = (
  data: EstimateFormData
): ValidationResult => {
  return validateCorporationForm(data as CorporationFormData);
};
