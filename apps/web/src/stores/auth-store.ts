import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface UserInfo {
  uid: number;
  username: string;
  name: string;
}

export interface Session {
  token: string;
  expiresAt: number;
}

interface AuthState {
  session: Session | null;
  user: UserInfo | null;
  permissions: string[];

  isLoggedIn: () => boolean;
  setSession: (session: Session) => void;
  setProfile: (user: UserInfo, permissions: string[]) => void;
  setAuth: (session: Session, user: UserInfo, permissions: string[]) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      session: null,
      user: null,
      permissions: [],

      isLoggedIn: () => {
        const { session } = get();

        return !!session
          && typeof session.token === "string"
          && !!session.token
          && Date.now() < session.expiresAt;
      },
      setSession: session => set({ session }),
      setProfile: (user, permissions) => set({ user, permissions }),
      setAuth: (session, user, permissions) => set({ session, user, permissions }),
      logout: () => set({ session: null, user: null, permissions: [] })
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
