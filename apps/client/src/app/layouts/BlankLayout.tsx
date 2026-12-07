import { Outlet } from "react-router-dom";

/**
 * Main layout component that provides basic page structure
 */
export function BlankLayout() {
  return (
    <>
      <main>
        <Outlet />
      </main>
    </>
  );
}
