import { addressSearchHandlers } from "./addressSearch";
import { authHandlers } from "./auth";
import { healthHandlers } from "./health";
import { inquiriesHandlers } from "./inquiries";
import { leaseHandlers } from "./lease";
import { solarHandlers } from "./solar";

/**
 * Combined MSW API handlers for mocking HTTP requests
 */
export const handlers = [
  ...addressSearchHandlers,
  ...authHandlers,
  ...healthHandlers,
  ...inquiriesHandlers,
  ...leaseHandlers,
  ...solarHandlers,
];
