import { create } from "zustand";

export type NetworkStatus = "online" | "unstable" | "offline";

type NetworkStore = {
  status: NetworkStatus;
  isInitialized: boolean;
  setStatus: (status: NetworkStatus) => void;
  setInitialized: (value: boolean) => void;
};

export const useNetworkStore = create<NetworkStore>()((set) => ({
  status: "online",
  isInitialized: false,
  setStatus: (status) => set({ status }),
  setInitialized: (value) => set({ isInitialized: value }),
}));
