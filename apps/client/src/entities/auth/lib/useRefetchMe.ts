import { useQueryClient } from "@tanstack/react-query";

import { authQueryOptions } from ".";

export function useRefetchMe() {
  const queryClient = useQueryClient();

  return () =>
    queryClient.invalidateQueries({
      queryKey: authQueryOptions.queryKey,
    });
}
