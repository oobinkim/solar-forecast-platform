import { create } from "zustand";
import { devtools } from "zustand/middleware";

import type { User } from "./type";

interface AuthState {
  user: null | User;
  setUser: (user: AuthState["user"]) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  devtools(
    set => ({
      user: null,

      // 사용자 정보 설정
      setUser(user) {
        set({ user }, false, "auth/setUser");
      },

      // 로그아웃
      logout() {
        set({ user: null }, false, "auth/logout");
      },
    }),
    { name: "AuthStore" } // DevTools에서 표시될 이름
  )
);
