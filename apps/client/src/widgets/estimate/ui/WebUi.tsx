import {
  LocationSearch,
  WebLayout,
  Step1LocationList,
  Step2DrawPolygon,
  Step3Form,
} from "@src/features";
import { useEstimateStore } from "@src/entities";

export function WebUi() {
  const { currentStep } = useEstimateStore(state => state);

  const stepComponents = {
    1: <Step1LocationList />,
    2: <Step2DrawPolygon />,
    3: <Step3Form />,
  };

  const currentComponent =
    stepComponents[currentStep as keyof typeof stepComponents];

  return (
    <WebLayout>
      <LocationSearch />
      {currentComponent}
    </WebLayout>
  );
}
