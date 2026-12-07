import { forwardRef } from "react";

import { TextField, Title } from "@solarteq/design-system";

interface ElectricityBillFieldProps {
  value: number | null;
  onChange: (value: string) => void;
  invalid?: boolean;
}

export const ElectricityBillField = forwardRef<
  HTMLInputElement,
  ElectricityBillFieldProps
>(({ value, onChange, invalid }, ref) => (
  <div className="w-full space-y-[8px]">
    <Title as="h3">최근 한 달 전기요금</Title>
    <TextField
      type="number"
      format="thousands"
      invalid={invalid}
      maxLength={10}
    >
      <TextField.Input
        ref={ref}
        value={value || ""}
        onChange={e => onChange(e.target.value)}
        placeholder="전기요금을 입력해주세요"
      />
      <TextField.Icon>원</TextField.Icon>
      <TextField.HelperText>
        최근 한 달 전기요금을 입력해주세요.
      </TextField.HelperText>
    </TextField>
  </div>
));

ElectricityBillField.displayName = "ElectricityBillField";
