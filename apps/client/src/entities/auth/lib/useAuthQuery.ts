import { useQuery } from "@tanstack/react-query";

import { authQueryOptions } from ".";

export function useAuthQuery() {
  return useQuery(authQueryOptions);
}
