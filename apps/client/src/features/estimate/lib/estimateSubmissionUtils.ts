import type {
  EstimateFormData,
  ErrorResponse,
  SelectedLocation,
} from "../model";

export const normalizeSubmissionData = (
  formData: EstimateFormData,
  selectedLocation?: SelectedLocation | null
) => {
  return {
    so_inquiry_type: formData.so_inquiry_type,
    so_customer_type: formData.so_customer_type,
    so_last_month_electricity_bill: formData.so_last_month_electricity_bill,
    so_user_zip_code:
      selectedLocation?.zipCode || formData.so_user_zip_code || null,
    so_user_address1:
      selectedLocation?.address || formData.so_user_address1 || null,
    so_user_address2: formData.so_user_address2 || null,
  };
};

export const extractErrorMessage = async (err: unknown): Promise<string> => {
  if (err && typeof err === "object" && "response" in err) {
    const errorResponse = err as {
      response: { json(): Promise<ErrorResponse> };
    };
    try {
      const errorData = await errorResponse.response.json();
      return (
        errorData.data?.so_user_address2 ||
        errorData.error ||
        errorData.message ||
        "견적 요청에 실패했습니다. 다시 시도해주세요."
      );
    } catch {
      return "견적 요청에 실패했습니다. 다시 시도해주세요.";
    }
  }
  return "견적 요청에 실패했습니다. 다시 시도해주세요.";
};
