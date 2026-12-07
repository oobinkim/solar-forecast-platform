import { forwardRef } from "react";

import { TextField, Title } from "@solarteq/design-system";

interface PhoneFieldProps {
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
}

export const PhoneField = forwardRef<HTMLInputElement, PhoneFieldProps>(
  ({ value, onChange, invalid }, ref) => (
    <div className="w-full space-y-[8px]">
      <Title as="h3">연락처</Title>
      <TextField type="tel" invalid={invalid}>
        <TextField.Input
          ref={ref}
          value={value}
          onChange={e => onChange(e.target.value)}
          inputMode="numeric"
          pattern="[0-9]{9,11}"
          placeholder="휴대폰 번호를 입력해주세요 ('-' 제외)"
        />
        <TextField.HelperText>연락처를 입력해주세요.</TextField.HelperText>
      </TextField>
    </div>
  )
);

PhoneField.displayName = "PhoneField";

interface EmailFieldProps {
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
}

export const EmailField = forwardRef<HTMLInputElement, EmailFieldProps>(
  ({ value, onChange, invalid }, ref) => (
    <div className="w-full space-y-[8px]">
      <Title as="h3">이메일</Title>
      <TextField type="email" invalid={invalid}>
        <TextField.Input
          ref={ref}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder="이메일을 입력해주세요"
        />
        <TextField.HelperText>이메일 주소를 입력해주세요.</TextField.HelperText>
      </TextField>
    </div>
  )
);

EmailField.displayName = "EmailField";
