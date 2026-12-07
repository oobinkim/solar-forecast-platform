import { forwardRef } from "react";

import { Menu, Title } from "@solarteq/design-system";

import { INQUIRY_TYPE_MAP, type InquiryType } from "../../model";

interface InquiryTypeFieldProps {
  value: InquiryType;
  onChange: (value: InquiryType) => void;
  invalid?: boolean;
}

export const InquiryTypeField = forwardRef<
  HTMLButtonElement,
  InquiryTypeFieldProps
>(function InquiryTypeField({ value, onChange, invalid }, ref) {
  return (
    <div className="w-full space-y-[8px]">
      <Title as="h3">문의사항</Title>
      <Menu ref={ref} variant={invalid ? "error" : undefined}>
        <Menu.Trigger>
          {value
            ? INQUIRY_TYPE_MAP[value as keyof typeof INQUIRY_TYPE_MAP] ||
              "선택해주세요"
            : "선택해주세요"}
        </Menu.Trigger>
        <Menu.SubText>문의사항을 선택해주세요.</Menu.SubText>
        <Menu.Content>
          {(Object.entries(INQUIRY_TYPE_MAP) as [InquiryType, string][]).map(
            ([key, label]) => (
              <Menu.Item
                key={key}
                onClick={() => onChange(key)}
                disabled={key !== "RE100" && key !== "POWER_GEN"}
              >
                {label}
              </Menu.Item>
            )
          )}
        </Menu.Content>
      </Menu>
    </div>
  );
});
