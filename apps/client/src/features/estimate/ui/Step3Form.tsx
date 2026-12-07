import { useState } from "react";
import { useShallow } from "zustand/react/shallow";

import { Alert, Button, Divider, Title } from "@solarteq/design-system";

import { useEstimateStore } from "@src/entities";
import {
  serializePolygon,
  serializePanelLayout,
  saveQuotationData,
} from "@src/features";
import { cm } from "@src/shared";

import {
  useEstimateForm,
  useEstimateSubmission,
  validateEstimateForm,
} from "../lib";
import {
  type CorporationFormData,
  type EstimateFormData,
  type IndividualFormData,
} from "../model";

import { BaseEstimateForm } from "./BaseEstimateForm";

export function Step3Form() {
  const {
    selectedLocation,
    setCurrentStep,
    drawnPolygon,
    panelLayoutResult,
    totalPanels,
    mapType,
  } = useEstimateStore(
    useShallow(state => ({
      selectedLocation: state.selectedLocation,
      setCurrentStep: state.setCurrentStep,
      drawnPolygon: state.drawnPolygon,
      panelLayoutResult: state.panelLayoutResult,
      totalPanels: state.totalPanels,
      mapType: state.mapType,
    }))
  );
  const { formData, handleChange } = useEstimateForm();
  const { submitEstimate, isSubmitting, error, clearError } =
    useEstimateSubmission();

  const [invalidKey, setInvalidKey] = useState<
    keyof CorporationFormData | keyof IndividualFormData | undefined
  >(undefined);

  const handleSubmitEstimate = async () => {
    clearError();

    const validationResult = validateEstimateForm(formData);

    if (!validationResult.isValid) {
      setInvalidKey(undefined);
      const key = validationResult.invalidKey as
        | keyof CorporationFormData
        | keyof IndividualFormData;
      queueMicrotask(() => setInvalidKey(key));
      return;
    }

    setInvalidKey(undefined);
    const success = await submitEstimate(formData, selectedLocation);

    if (success) {
      const quotationData = {
        location: selectedLocation
          ? {
              ...selectedLocation,
              detailedAddress: formData.so_user_address2,
            }
          : null,
        polygon: serializePolygon(drawnPolygon),
        panelLayout: serializePanelLayout(panelLayoutResult),
        totalPanels,
        mapType,
      };

      saveQuotationData(quotationData);

      const targetPath =
        formData.so_inquiry_type === "POWER_GEN" ? "/rps" : "/quotation";

      setTimeout(() => {
        window.open(targetPath, "_blank");
      }, 100);
    } else if (error) {
      void Alert.show({
        message: error,
        confirmText: "확인",
      });
    }
  };

  return (
    <>
      <Divider>
        <Divider.Rectangle />
      </Divider>
      <form
        className="flex h-full min-h-0 flex-col justify-between"
        onSubmit={e => {
          e.preventDefault();
          void handleSubmitEstimate();
        }}
      >
        <div className="flex w-full flex-col items-center gap-[16px] overflow-y-auto">
          <div
            className={cm(
              "relative flex w-full items-center justify-center",
              "border-line-default border-b-[1px]"
            )}
          >
            <Title as="h2">셀프 견적 양식</Title>
            <button
              className={cm(
                "material-icons text-font-tertiary",
                "aspect-square h-[24px] w-[24px] p-[4px] !text-[24px]",
                "absolute top-0 right-0"
              )}
              onClick={() => setCurrentStep(1)}
            >
              close
            </button>
          </div>

          <BaseEstimateForm
            data={formData}
            onChange={(field, value) =>
              handleChange(field as keyof EstimateFormData, value)
            }
            selectedLocation={selectedLocation}
            invalidKey={invalidKey}
          />
        </div>

        <div className="px-[16px] py-[24px]">
          <Button
            type="submit"
            variant="primary"
            className="w-full"
            disabled={isSubmitting}
          >
            <Button.Text>견적내기</Button.Text>
          </Button>
        </div>
      </form>
    </>
  );
}
