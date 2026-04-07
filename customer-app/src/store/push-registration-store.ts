import { create } from "zustand";
import { persist } from "zustand/middleware";

import { appPersistStorage } from "@/src/store/persist-storage";

export type PushPermissionStatus = "undetermined" | "granted" | "denied";
export type PushSyncStatus = "idle" | "ready_to_sync" | "token_rotated" | "error";

type PushRegistrationState = {
  installationId: string;
  permissionStatus: PushPermissionStatus;
  canAskAgain: boolean;
  expoPushToken?: string;
  nativePushToken?: string;
  lastRegisteredAt?: string;
  lastError?: string;
  syncStatus: PushSyncStatus;
  setPermissionState: (input: {
    permissionStatus: PushPermissionStatus;
    canAskAgain: boolean;
  }) => void;
  setPushTokens: (input: {
    expoPushToken?: string;
    nativePushToken?: string;
    rotated?: boolean;
  }) => void;
  setRegistrationError: (message?: string) => void;
  clearRegistrationError: () => void;
};

function createInstallationId() {
  return `install-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const usePushRegistrationStore = create<PushRegistrationState>()(
  persist(
    (set) => ({
      installationId: createInstallationId(),
      permissionStatus: "undetermined",
      canAskAgain: true,
      expoPushToken: undefined,
      nativePushToken: undefined,
      lastRegisteredAt: undefined,
      lastError: undefined,
      syncStatus: "idle",
      setPermissionState: ({ permissionStatus, canAskAgain }) =>
        set((state) => ({
          permissionStatus,
          canAskAgain,
          syncStatus:
            permissionStatus === "granted"
              ? state.syncStatus
              : state.syncStatus === "error"
                ? state.syncStatus
                : "idle",
        })),
      setPushTokens: ({ expoPushToken, nativePushToken, rotated = false }) =>
        set((state) => ({
          expoPushToken: expoPushToken ?? state.expoPushToken,
          nativePushToken: nativePushToken ?? state.nativePushToken,
          lastRegisteredAt: new Date().toISOString(),
          lastError: undefined,
          syncStatus: rotated ? "token_rotated" : "ready_to_sync",
        })),
      setRegistrationError: (message) =>
        set({
          lastError: message,
          syncStatus: message ? "error" : "idle",
        }),
      clearRegistrationError: () =>
        set({
          lastError: undefined,
          syncStatus: "idle",
        }),
    }),
    {
      name: "omt-push-registration-store",
      storage: appPersistStorage,
    },
  ),
);
