import { createBrowserRouter, RouterProvider } from "react-router-dom";

import { ErrorBoundary, DEFAULT_LANGUAGE } from "@src/shared";

import { LangLayout } from "../layouts";

import { langLoader, redirectDefaultLangLoader } from "./langLoader";
import { childrenRouter } from "./childrenRouter";

const router = createBrowserRouter([
  {
    // path 없음: 전역 래퍼 라우트
    errorElement: <ErrorBoundary />,
    children: [
      // 1) 기본 언어 ko: 언어 코드 없이 사용
      {
        path: "/",
        element: <LangLayout lang={DEFAULT_LANGUAGE} />,
        children: childrenRouter,
      },

      // 2) /ko 또는 /ko/... 으로 온 경우 -> 언어 코드 제거하고 리다이렉트
      {
        path: `/${DEFAULT_LANGUAGE}/*`,
        loader: redirectDefaultLangLoader,
      },

      // 3) 그 외 언어: /:lang, /:lang/about ...
      {
        path: "/:lang/*",
        loader: langLoader,
        element: <LangLayout />, // 여기서 params.lang 사용해서 i18n 세팅
        children: childrenRouter,
      },
    ],
  },
]);

export function Router() {
  return <RouterProvider router={router} />;
}
