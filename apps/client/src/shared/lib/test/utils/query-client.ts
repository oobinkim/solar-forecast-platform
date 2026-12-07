import { QueryClient } from "@tanstack/react-query";

/**
 * Create a test query client with disabled retries
 */
function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

export { createTestQueryClient };
export type { QueryClient };
