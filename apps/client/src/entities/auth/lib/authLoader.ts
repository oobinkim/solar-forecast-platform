import { QueryClient } from "@tanstack/react-query";

import { authQueryOptions } from ".";

/**
 * React Router loader for authentication data
 * Ensures auth data is prefetched before route renders
 */
export function authLoader(queryClient: QueryClient) {
  return async () => {
    // Prefetch auth data if not already cached
    const existingData = queryClient.getQueryData(authQueryOptions.queryKey);

    if (!existingData) {
      await queryClient.prefetchQuery(authQueryOptions);
    }

    return null;
  };
}

/**
 * Alternative loader that returns the auth data directly
 * Use this if you need the auth data in the route component immediately
 */
export function authDataLoader(queryClient: QueryClient) {
  return async () => {
    return await queryClient.ensureQueryData(authQueryOptions);
  };
}
