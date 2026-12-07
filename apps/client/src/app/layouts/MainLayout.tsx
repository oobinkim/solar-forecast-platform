import { Outlet } from "react-router-dom";

import { Navigation } from "@src/widgets";

/**
 * Main layout component that provides basic page structure
 */
export function MainLayout() {
  return (
    <>
      <Navigation />
      <main>
        <Outlet />
      </main>
    </>
  );
}
