import { api } from "@src/shared";

import type { User } from "../model/type";

export function getMe() {
  return api.get("/api/auth/me").json<User>();
}
