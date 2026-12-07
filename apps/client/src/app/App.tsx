import { Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { OverlayRoot } from "@solarteq/design-system";

import { SplashQuotation } from "@src/widgets";
import { i18n, I18nextProvider } from "@src/shared";
import { Router } from "./router";

import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <Suspense fallback={<SplashQuotation />}>
          <Router />
          <OverlayRoot />
        </Suspense>
      </I18nextProvider>
    </QueryClientProvider>
  );
}

export default App;
