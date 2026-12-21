import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface UserInfo {
  uid: number;
  userName: string;
  name: string;
}

interface AuthState {
  token: string | null;
  user: UserInfo | null;
  permissions: string[];

  setToken: (token: string) => void;
  setProfile: (user: UserInfo, permissions: string[]) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    set => ({
      token: null,
      user: null,
      permissions: [],

      setToken: token => set({ token }),
      setProfile: (user, permissions) => set({ user, permissions }),
      logout: () => set({ token: null, user: null, permissions: [] })
    }),
    {
      name: "pos-auth-storage",
      partialize: s => ({ token: s.token })
    }
  )
);
