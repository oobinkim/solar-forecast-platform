import { type RefObject, useEffect, useRef } from "react";

import type { LocationResult } from "@src/entities";

import type {
  CorporationFormData,
  EstimateFormData,
  IndividualFormData,
} from "../model";

import {
  AddressFields,
  ElectricityBillField,
  InquiryTypeField,
} from "./form-fields";

type FieldKey = keyof CorporationFormData | keyof IndividualFormData;
type ScrollableNode = HTMLElement | null;

const SMOOTH_SCROLL_DURATION_MS = 300;

function smoothScrollIntoView(
  element: HTMLElement,
  block: ScrollLogicalPosition = "center"
) {
  let scrollParent: HTMLElement | null = element.parentElement;
  while (scrollParent) {
    const { overflowY, overflow } = getComputedStyle(scrollParent);
    const canScroll =
      scrollParent.scrollHeight > scrollParent.clientHeight &&
      (overflowY === "auto" ||
        overflowY === "scroll" ||
        overflow === "auto" ||
        overflow === "scroll");
    if (canScroll) break;
    scrollParent = scrollParent.parentElement;
  }

  if (!scrollParent) {
    if (typeof element.scrollIntoView === "function") {
      element.scrollIntoView({ behavior: "smooth", block });
    }
    return;
  }

  const rect = element.getBoundingClientRect();
  const parentRect = scrollParent.getBoundingClientRect();
  const targetScrollTop =
    scrollParent.scrollTop +
    rect.top -
    parentRect.top -
    (scrollParent.clientHeight / 2 - rect.height / 2);

  const startTop = scrollParent.scrollTop;
  const distance = targetScrollTop - startTop;
  const startTime = performance.now();

  function step(now: number) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / SMOOTH_SCROLL_DURATION_MS, 1);
    const eased = 1 - (1 - progress) ** 2;
    scrollParent!.scrollTop = startTop + distance * eased;
    if (progress < 1) requestAnimationFrame(step);
  }

  requestAnimationFrame(step);
}

interface BaseEstimateFormProps {
  data: EstimateFormData;
  onChange: (field: FieldKey, value: string | number | boolean) => void;
  selectedLocation?: LocationResult | null;
  invalidKey?: FieldKey;
}

export function BaseEstimateForm({
  data,
  onChange,
  selectedLocation,
  invalidKey,
}: BaseEstimateFormProps) {
  const so_user_address2 = useRef<HTMLInputElement>(null);
  const so_last_month_electricity_bill = useRef<HTMLInputElement>(null);
  const so_inquiry_type = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!invalidKey) return;

    const refMap: Partial<Record<FieldKey, RefObject<ScrollableNode>>> = {
      so_inquiry_type,
      so_user_address2,
      so_last_month_electricity_bill,
    };

    const node = refMap[invalidKey]?.current;
    if (!node) return;

    smoothScrollIntoView(node, "center");

    if (
      node instanceof HTMLInputElement ||
      node instanceof HTMLTextAreaElement ||
      node instanceof HTMLButtonElement
    ) {
      node.focus();
      if (
        node instanceof HTMLInputElement ||
        node instanceof HTMLTextAreaElement
      ) {
        node.select();
      }
    }
  }, [invalidKey]);

  return (
    <>
      <InquiryTypeField
        ref={so_inquiry_type}
        value={data.so_inquiry_type}
        onChange={value => onChange("so_inquiry_type", value)}
        invalid={invalidKey === "so_inquiry_type"}
      />

      <AddressFields
        ref={so_user_address2}
        zipCode={data.so_user_zip_code}
        address1={data.so_user_address1}
        address2={data.so_user_address2}
        selectedLocation={selectedLocation}
        onAddress2Change={value => onChange("so_user_address2", value)}
        invalidAddress2={invalidKey === "so_user_address2"}
      />

      <ElectricityBillField
        ref={so_last_month_electricity_bill}
        value={data.so_last_month_electricity_bill}
        onChange={value => onChange("so_last_month_electricity_bill", value)}
        invalid={invalidKey === "so_last_month_electricity_bill"}
      />
    </>
  );
}
