import { useState } from "react";

import type { EstimateFormData } from "../model";

import { getInitialFormData } from "./estimateFormUtils";

export function useEstimateForm() {
  const [formData, setFormData] = useState<EstimateFormData>(() =>
    getInitialFormData()
  );

  const handleChange = (
    field: keyof EstimateFormData,
    value: string | number | boolean | null
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  return {
    formData,
    handleChange,
    resetForm: () => setFormData(getInitialFormData()),
  };
}
