import { forwardRef } from "react";

import { TextArea, Title } from "@solarteq/design-system";

interface InquiryContentFieldProps {
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
}

export const InquiryContentField = forwardRef<
  HTMLTextAreaElement,
  InquiryContentFieldProps
>(({ value, onChange, invalid }, ref) => (
  <div className="w-full space-y-[8px]">
    <Title as="h3">문의 내용</Title>
    <TextArea maxLength={50} invalid={invalid}>
      <TextArea.Input
        ref={ref}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder="50자 이내로 작성해주세요"
      />
      <TextArea.HelperText>문의 내용을 입력해주세요.</TextArea.HelperText>
    </TextArea>
  </div>
));

InquiryContentField.displayName = "InquiryContentField";
