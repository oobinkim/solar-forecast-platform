import { forwardRef } from "react";

import { CheckBox, Divider, TextArea } from "@solarteq/design-system";

import { personalInfoConsent } from "../../model";

interface PrivacyConsentFieldProps {
  value: boolean;
  onChange: (value: boolean) => void;
}

export const PrivacyConsentField = forwardRef<
  HTMLDivElement,
  PrivacyConsentFieldProps
>(function PrivacyConsentField({ value, onChange }, ref) {
  return (
    <>
      <Divider>
        <Divider.Line />
      </Divider>

      <div ref={ref} className="w-full space-y-[8px]">
        <CheckBox value={value || false} onChange={onChange}>
          <CheckBox.Title>개인정보 수집 및 이용 동의</CheckBox.Title>
        </CheckBox>

        <TextArea>
          <TextArea.Input readOnly value={personalInfoConsent} />
        </TextArea>
      </div>
    </>
  );
});
