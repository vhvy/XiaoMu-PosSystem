import type { ClientType, RoleType } from "@repo/shared/schema";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface UserInfo {
  uid: number;
  username: string;
  name: string;
  roleType: RoleType;
}

export interface Session {
  token: string;
  expiresAt: number;
}

interface AuthState {
  session: Session | null;
  user: UserInfo | null;
  clientType: ClientType | null;
  permissions: string[];

  isLoggedIn: () => boolean;
  setSession: (session: Session) => void;
  setProfile: (user: UserInfo, clientType: ClientType, permissions: string[]) => void;
  setAuth: (session: Session, user: UserInfo, clientType: ClientType, permissions: string[]) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      session: null,
      user: null,
      clientType: null,
      permissions: [],

      isLoggedIn: () => {
        const { session } = get();

        return !!session
          && typeof session.token === "string"
          && !!session.token
          && Date.now() < session.expiresAt;
      },
      setSession: session => set({ session, user: null, clientType: null, permissions: [] }),
      setProfile: (user, clientType, permissions) => set({ user, clientType, permissions }),
      setAuth: (session, user, clientType, permissions) => set({ session, user, clientType, permissions }),
      logout: () => set({ session: null, user: null, clientType: null, permissions: [] })
    }),
    {
      name: "pos-auth-storage",
      partialize: s => ({ session: s.session }),
      onRehydrateStorage: () => (state, error) => {
        if (error || !state) return;
        if (state.session && !state.isLoggedIn()) {
          state.logout();
        }
      },
    }
  )
);
