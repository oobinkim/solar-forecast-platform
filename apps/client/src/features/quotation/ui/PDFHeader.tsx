import { IconSolarteqLogo } from "@src/widgets";

/**
 * PDF용 헤더 컴포넌트
 */
export function Header() {
  return (
    <div className="flex w-full flex-col items-center pt-[32px]">
      <IconSolarteqLogo />
      <h3 className="heading3 py-[8px]">리스 사업 개요</h3>
    </div>
  );
}
