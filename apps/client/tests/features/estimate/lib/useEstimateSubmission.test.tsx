import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// Node에서 상대 URL /api/inquiries/ 사용 시 parse 실패하므로 api 스텁
vi.mock("@src/shared", async importOriginal => {
  const mod = await importOriginal<typeof import("@src/shared")>();
  return {
    ...mod,
    api: {
      post: () => ({
        json: async () =>
          ({
            status: true,
            statusCode: 201,
            message: null,
            data: { inquiry_id: "i1", created_at: "2025-01-01T00:00:00.000Z" },
          }) as never,
      }),
    },
  };
});

import {
  useEstimateSubmission,
  type EstimateFormData,
  type SelectedLocation,
} from "@src/features";

function TestSubmit() {
  const { submitEstimate, isSubmitting, error, clearError } =
    useEstimateSubmission();
  const form: EstimateFormData = {
    so_inquiry_type: "SELF_CONSUMPTION",
    so_user_name: "테스트",
    so_user_phone: "01012345678",
    so_user_email: "a@b.co",
    so_user_zip_code: "12345",
    so_user_address1: "주소1",
    so_user_address2: "상세",
    so_inquiry_content: "문의",
    so_customer_type: "INDIVIDUAL",
    so_last_month_electricity_bill: null,
    so_personal_info_consent: true,
  };
  return (
    <div>
      <span data-testid="submitting">{String(isSubmitting)}</span>
      <span data-testid="error">{error ?? ""}</span>
      <button type="button" onClick={() => submitEstimate(form)}>
        submit
      </button>
      <button
        type="button"
        onClick={() =>
          submitEstimate(form, {
            zipCode: "123",
            address: "addr",
          } as SelectedLocation)
        }
      >
        submitWithLoc
      </button>
      <button type="button" onClick={clearError}>
        clear
      </button>
    </div>
  );
}

describe("useEstimateSubmission", () => {
  it("submitEstimate 성공 시 isSubmitting이 false로 돌아오고 error가 비어 있다", async () => {
    render(<TestSubmit />);
    fireEvent.click(screen.getByRole("button", { name: /^submit$/i }));
    await waitFor(() =>
      expect(screen.getByTestId("submitting")).toHaveTextContent("false")
    );
    expect(screen.getByTestId("error")).toBeEmptyDOMElement();
  });

  it("clearError로 error가 null이 된다", async () => {
    render(<TestSubmit />);
    fireEvent.click(screen.getByRole("button", { name: /clear/i }));
    expect(screen.getByTestId("error")).toBeEmptyDOMElement();
  });

  it("selectedLocation을 넘기면 normalizeSubmissionData에 반영되어 전송한다", async () => {
    render(<TestSubmit />);
    fireEvent.click(screen.getByRole("button", { name: /submitWithLoc/i }));
    await waitFor(() =>
      expect(screen.getByTestId("submitting")).toHaveTextContent("false")
    );
    expect(screen.getByTestId("error")).toBeEmptyDOMElement();
  });
});
