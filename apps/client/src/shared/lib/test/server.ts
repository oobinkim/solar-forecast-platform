import { setupServer } from "msw/node";

import { handlers } from "@mocks/handlers";

/**
 * MSW server setup for testing environment
 */
export const server = setupServer(...handlers);
