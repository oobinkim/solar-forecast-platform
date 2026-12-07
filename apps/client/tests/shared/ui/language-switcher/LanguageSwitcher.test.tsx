import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const mockNavigateWithLang = vi.fn();

vi.mock("@src/shared/lib/navigation", async importOriginal => {
  const mod =
    await importOriginal<typeof import("@src/shared/lib/navigation")>();
  return {
    ...mod,
    useLangNavigate: () => ({ navigateWithLang: mockNavigateWithLang }),
  };
});

import { render as customRender } from "@shared-test";
import { LanguageSwitcher } from "@src/shared";

describe("LanguageSwitcher", () => {
  it("select를 렌더하고, 옵션 변경 시 navigateWithLang이 pathWithoutLang과 선택한 언어로 호출된다", async () => {
    customRender(<LanguageSwitcher />, { initialEntries: ["/"] });
    const select = screen.getByRole("combobox");
    expect(select).toBeInTheDocument();

    await userEvent.selectOptions(select, "en");

    expect(mockNavigateWithLang).toHaveBeenCalledWith("/", "en");
  });
});
