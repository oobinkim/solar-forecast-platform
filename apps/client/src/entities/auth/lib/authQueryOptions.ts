import { queryOptions } from "@tanstack/react-query";

import { getMe } from "../api";

export const authQueryOptions = queryOptions({
  queryKey: ["auth", "me"],
  queryFn: getMe,
  refetchOnWindowFocus: true,
});
