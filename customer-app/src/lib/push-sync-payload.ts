import { Platform } from "react-native";

import { useAuthStore } from "@/src/store/auth-store";
import { useProfileStore } from "@/src/store/profile-store";
import { usePushRegistrationStore } from "@/src/store/push-registration-store";

export function getPushRegistrationSnapshotForApi() {
  const pushState = usePushRegistrationStore.getState();
  const authState = useAuthStore.getState();
  const profileState = useProfileStore.getState();

  return {
    installationId: pushState.installationId,
    platform: Platform.OS,
    permissionStatus: pushState.permissionStatus,
    canAskAgain: pushState.canAskAgain,
    expoPushToken: pushState.expoPushToken,
    nativePushToken: pushState.nativePushToken,
    syncStatus: pushState.syncStatus,
    lastRegisteredAt: pushState.lastRegisteredAt,
    updatedAt: new Date().toISOString(),
    isAuthenticated: authState.isAuthenticated,
    authMethod: authState.authMethod,
    phoneVerified: authState.phoneVerified,
    userProfile: authState.isAuthenticated
      ? {
          email: profileState.email || undefined,
          phone: profileState.phone || undefined,
        }
      : undefined,
  };
}
