import { forwardRef } from "react";

import { TextField, Title } from "@solarteq/design-system";

interface UserNameFieldProps {
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  userType: "corporation" | "individual";
}

export const UserNameField = forwardRef<HTMLInputElement, UserNameFieldProps>(
  ({ value, onChange, invalid, userType }, ref) => {
    const label = userType === "corporation" ? "담당자명" : "신청자명";
    const placeholder = `${label}을 입력해주세요`;

    return (
      <div className="w-full space-y-[8px]">
        <Title as="h3">{label}</Title>
        <TextField invalid={invalid}>
          <TextField.Input
            ref={ref}
            value={value}
            onChange={e => onChange(e.target.value)}
            placeholder={placeholder}
          />
          <TextField.HelperText>{placeholder}.</TextField.HelperText>
        </TextField>
      </div>
    );
  }
);

UserNameField.displayName = "UserNameField";
