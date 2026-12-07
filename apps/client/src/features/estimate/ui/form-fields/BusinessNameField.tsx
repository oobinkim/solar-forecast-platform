import { forwardRef } from "react";

import { TextField, Title } from "@solarteq/design-system";

interface BusinessNameFieldProps {
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
}

export const BusinessNameField = forwardRef<
  HTMLInputElement,
  BusinessNameFieldProps
>(({ value, onChange, invalid }, ref) => (
  <div className="w-full space-y-[8px]">
    <Title as="h3">상호명</Title>
    <TextField invalid={invalid}>
      <TextField.Input
        ref={ref}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder="상호명을 입력해주세요"
      />
      <TextField.HelperText>상호명을 입력해주세요.</TextField.HelperText>
    </TextField>
  </div>
));

BusinessNameField.displayName = "BusinessNameField";
