import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { useEstimateStore } from "@src/entities";
import { useEstimateForm } from "@src/features";

function TestForm() {
  const { formData, handleChange, handleUserTypeChange, userType, resetForm } =
    useEstimateForm();
  return (
    <div>
      <span data-testid="userType">{userType}</span>
      <input
        data-testid="so_user_name"
        value={formData.so_user_name}
        onChange={e => handleChange("so_user_name", e.target.value)}
      />
      <input
        data-testid="so_last_month_electricity_bill"
        type="number"
        value={formData.so_last_month_electricity_bill ?? ""}
        onChange={e =>
          handleChange(
            "so_last_month_electricity_bill",
            e.target.value ? Number(e.target.value) : null
          )
        }
      />
      <button type="button" onClick={() => handleUserTypeChange("individual")}>
        individual
      </button>
      <button type="button" onClick={() => handleUserTypeChange("corporation")}>
        corporation
      </button>
      <button type="button" onClick={resetForm}>
        reset
      </button>
      {"so_business_name" in formData && (
        <input
          data-testid="so_business_name"
          value={formData.so_business_name}
          onChange={e => handleChange("so_business_name", e.target.value)}
        />
      )}
    </div>
  );
}

describe("useEstimateForm", () => {
  beforeEach(() => {
    useEstimateStore.setState({ userType: "corporation" });
  });

  afterEach(() => {
    useEstimateStore.getState().resetStore();
  });

  it("초기 formData는 userType에 따라 corporation이면 so_business_name이 있다", () => {
    useEstimateStore.setState({ userType: "corporation" });
    render(<TestForm />);
    expect(screen.getByTestId("so_business_name")).toBeInTheDocument();
  });

  it("handleChange로 필드값이 갱신된다", () => {
    render(<TestForm />);
    fireEvent.change(screen.getByTestId("so_user_name"), {
      target: { value: "홍길동" },
    });
    expect(screen.getByTestId("so_user_name")).toHaveValue("홍길동");
  });

  it("handleUserTypeChange로 individual로 바꾸면 so_business_name이 사라진다", () => {
    useEstimateStore.setState({ userType: "corporation" });
    render(<TestForm />);
    expect(screen.getByTestId("so_business_name")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /individual/i }));
    expect(screen.queryByTestId("so_business_name")).not.toBeInTheDocument();
  });

  it("handleUserTypeChange로 corporation으로 바꾸면 so_business_name이 생긴다", () => {
    useEstimateStore.setState({ userType: "individual" });
    render(<TestForm />);
    expect(screen.queryByTestId("so_business_name")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /corporation/i }));
    expect(screen.getByTestId("so_business_name")).toBeInTheDocument();
  });

  it("resetForm으로 초기값으로 되돌린다", () => {
    render(<TestForm />);
    fireEvent.change(screen.getByTestId("so_user_name"), {
      target: { value: "수정" },
    });
    fireEvent.click(screen.getByRole("button", { name: /reset/i }));
    expect(screen.getByTestId("so_user_name")).toHaveValue("");
  });
});
