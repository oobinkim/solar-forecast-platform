import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "@src/app/App.tsx";
import { initializeI18n } from "@src/shared";

async function enableMocking(): Promise<void> {
  if (import.meta.env.DEV && import.meta.env.VITE_USE_MSW === "true") {
    const { initMSW } = await import("@mocks");
    await initMSW();
  }
}

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element not found");
}

Promise.all([enableMocking(), initializeI18n()]).then(() => {
  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
});
