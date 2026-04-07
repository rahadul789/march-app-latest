import { registerForPushNotificationsAsync } from "@/src/lib/push-notifications";
import { usePushRegistrationStore } from "@/src/store/push-registration-store";

export async function requestAndSyncPushNotifications() {
  const result = await registerForPushNotificationsAsync({
    promptIfNeeded: true,
  });

  const pushState = usePushRegistrationStore.getState();
  pushState.setPermissionState({
    permissionStatus: result.permissionStatus,
    canAskAgain: result.canAskAgain,
  });

  if (result.ok) {
    pushState.setPushTokens({
      expoPushToken: result.expoPushToken,
      nativePushToken: result.nativePushToken,
    });
    pushState.clearRegistrationError();
  } else {
    pushState.setRegistrationError(result.error);
  }

  return result;
}
