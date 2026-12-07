import type { RouteObject } from "react-router-dom";
import { Navigate } from "react-router-dom";

import {
  // HomePage,
  EstimatePage,
  QuotationPage,
  RpsPage,
} from "@src/pages";

import { BlankLayout, MainLayout } from "../layouts";

const childrenRouter: RouteObject[] = [
  {
    // 섹션별 레이아웃 구조
    element: <MainLayout />,
    children: [
      {
        index: true,
        // element: <HomePage />,
        element: <Navigate to="/estimate" replace />,
      },
    ],
  },
  {
    element: <BlankLayout />,
    children: [
      {
        path: "estimate",
        element: <EstimatePage />,
      },
      {
        path: "quotation",
        element: <QuotationPage />,
      },
      {
        path: "rps",
        element: <RpsPage />,
      },
    ],
  },
];

export { childrenRouter };
