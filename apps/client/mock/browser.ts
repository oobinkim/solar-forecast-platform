import { setupWorker } from "msw/browser";

import { handlers } from "./handlers";

/**
 * MSW browser worker setup for development environment
 */
export const worker = setupWorker(...handlers);
