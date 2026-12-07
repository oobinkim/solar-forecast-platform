import { describe, expect, it } from "vitest";

import { LangLink } from "@src/shared";
import { render, screen } from "@shared-test";

describe("LangLink", () => {
  it('to="/estimate", initialEntries=["/"](ko)일 때 Link의 href가 /estimate이다', () => {
    render(
      <LangLink to="/estimate" data-testid="LangLink">
        이동
      </LangLink>,
      { initialEntries: ["/"] }
    );
    const link = screen.getByTestId("LangLink");
    expect(link).toHaveAttribute("href", "/estimate");
  });

  it('to="/estimate", initialEntries=["/en"], lang 없을 때 href가 /en/estimate이다', () => {
    render(
      <LangLink to="/estimate" data-testid="LangLink">
        이동
      </LangLink>,
      { initialEntries: ["/en"] }
    );
    const link = screen.getByTestId("LangLink");
    expect(link).toHaveAttribute("href", "/en/estimate");
  });

  it('to="/estimate", lang="en"이면 href가 /en/estimate이다', () => {
    render(
      <LangLink to="/estimate" lang="en" data-testid="LangLink">
        이동
      </LangLink>,
      { initialEntries: ["/"] }
    );
    const link = screen.getByTestId("LangLink");
    expect(link).toHaveAttribute("href", "/en/estimate");
  });
});
