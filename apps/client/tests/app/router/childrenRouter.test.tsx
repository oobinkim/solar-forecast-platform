import { render } from "@testing-library/react";
import { createElement } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { childrenRouter } from "@src/app/router/childrenRouter";

describe("childrenRouter", () => {
  it("루트(/)는 /estimate로 리다이렉트한다", () => {
    const router = createMemoryRouter(childrenRouter, {
      initialEntries: ["/"],
    });
    render(createElement(RouterProvider, { router }));
    expect(router.state.location.pathname).toBe("/estimate");
  });

  it("구성: MainLayout(index·Navigate), BlankLayout(estimate·quotation) 경로를 갖는다", () => {
    const main = childrenRouter[0];
    const blank = childrenRouter[1];
    expect(main?.element).toBeDefined();
    expect((main?.children as unknown[])?.[0]).toMatchObject({ index: true });
    expect(blank?.children).toBeDefined();
    const paths = ((blank?.children as { path?: string }[]) ?? []).map(
      c => c.path
    );
    expect(paths).toContain("estimate");
    expect(paths).toContain("quotation");
  });
});
