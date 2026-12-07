import { forwardRef } from "react";

import { TextField, Title } from "@solarteq/design-system";

import type { LocationResult } from "@src/entities";

interface AddressFieldsProps {
  zipCode: string;
  address1: string;
  address2: string;
  selectedLocation?: LocationResult | null;
  onAddress2Change: (value: string) => void;
  invalidAddress2?: boolean;
}

export const AddressFields = forwardRef<HTMLInputElement, AddressFieldsProps>(
  (
    {
      zipCode,
      address1,
      address2,
      selectedLocation,
      onAddress2Change,
      invalidAddress2,
    },
    ref
  ) => (
    <div className="w-full space-y-[8px]">
      <Title as="h3">설치 주소</Title>

      <TextField>
        <TextField.Input
          value={selectedLocation?.zipCode || zipCode}
          placeholder="우편번호"
          readOnly
        />
      </TextField>

      <TextField>
        <TextField.Input
          value={selectedLocation?.address || address1}
          placeholder="주소"
          readOnly
        />
      </TextField>

      <TextField invalid={invalidAddress2}>
        <TextField.Input
          ref={ref}
          value={address2}
          onChange={e => onAddress2Change(e.target.value)}
          placeholder="상세주소를 입력해주세요"
        />
        <TextField.HelperText>상세 주소를 입력해주세요.</TextField.HelperText>
      </TextField>
    </div>
  )
);

AddressFields.displayName = "AddressFields";
