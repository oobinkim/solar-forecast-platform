import { useState } from "react";

import { api } from "@src/shared";

import type {
  EstimateFormData,
  CreateInquiryResponse,
  SelectedLocation,
} from "../model";

import {
  extractErrorMessage,
  normalizeSubmissionData,
} from "./estimateSubmissionUtils";

export function useEstimateSubmission() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitEstimate = async (
    formData: EstimateFormData,
    selectedLocation?: SelectedLocation | null
  ): Promise<boolean> => {
    setIsSubmitting(true);
    setError(null);

    try {
      const submissionData = normalizeSubmissionData(
        formData,
        selectedLocation
      );

      await api
        .post("/api/inquiries/", { json: submissionData })
        .json<CreateInquiryResponse>();

      return true;
    } catch (err: unknown) {
      console.error("Failed to submit estimate:", err);
      setError(await extractErrorMessage(err));
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    submitEstimate,
    isSubmitting,
    error,
    clearError: () => setError(null),
  };
}
