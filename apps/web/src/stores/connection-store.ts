import type { ConnectionStatus } from "#libs/websocket.ts";
import { create } from "zustand";

interface ConnectionStore {
  status: ConnectionStatus;

  setStatus: (status: ConnectionStatus) => void;
}

export const useConnectionStore = create<ConnectionStore>()(set => ({
  status: "disconnected",
  setStatus: connectionStatus => set({ status: connectionStatus })
}));