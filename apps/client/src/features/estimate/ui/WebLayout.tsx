import type { ReactNode } from "react";

import { cm } from "@src/shared";

export function WebLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className={cm(
        "absolute top-[24px] bottom-[24px] left-[24px]",
        "rounded-[16px] bg-white",
        "flex w-full max-w-[450px] flex-col"
      )}
    >
      {children}
    </div>
  );
}
