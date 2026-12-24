import { create } from "zustand";
import { persist } from "zustand/middleware";

interface ConfigStore {
  serverUrl: string;

  setServerUrl: (url: string) => void;
}

export const useConfigStore = create<ConfigStore>()(
  persist(
    set => ({
      serverUrl: "",

      setServerUrl: (serverUrl) => set({ serverUrl })
    }),
    {
      name: "pos-config-storage",
      partialize: s => ({ serverUrl: s.serverUrl })
    }
  )
);