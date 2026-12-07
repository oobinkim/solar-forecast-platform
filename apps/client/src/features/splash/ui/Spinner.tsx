import { Loading } from "@solarteq/design-system";

export function Spinner() {
  return (
    <div className="flex flex-col items-center justify-center gap-[16px]">
      <Loading appearance="outline" />
      <span className="text-font-secondary body1">잠시만 기다려주세요.</span>
    </div>
  );
}
