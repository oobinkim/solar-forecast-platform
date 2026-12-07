import { useEffect } from "react";

import { IconSolarteq, Spinner, Subtitle } from "@src/features";

export function SplashQuotation() {
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-[9999] flex h-screen flex-col items-center justify-center gap-[121px] bg-white"
      style={{
        paddingRight: `${window.innerWidth - document.documentElement.clientWidth}px`,
      }}
    >
      <div className="flex flex-col items-center justify-center gap-[16px]">
        <IconSolarteq />
        <Subtitle />
      </div>
      <Spinner />
    </div>
  );
}
