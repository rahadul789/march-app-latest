import { useEffect } from "react";
import { router } from "expo-router";
import * as Notifications from "expo-notifications";

import {
  buildRuntimeNotificationItem,
  getNotificationRoute,
  registerForPushNotificationsAsync,
} from "@/src/lib/push-notifications";
import { cancelAllScheduledLifecycleNotifications as cancelScheduledOrderNotifications } from "@/src/lib/order-notifications";
import { useAuthStore } from "@/src/store/auth-store";
import { useNotificationsStore } from "@/src/store/notifications-store";
import { useProfileStore } from "@/src/store/profile-store";
import { usePushRegistrationStore } from "@/src/store/push-registration-store";

export function PushNotificationsBridge() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const orderUpdatesEnabled = useProfileStore(
    (state) => state.orderUpdatesEnabled,
  );
  const promoAlertsEnabled = useProfileStore((state) => state.promoAlertsEnabled);
  const setPermissionState = usePushRegistrationStore(
    (state) => state.setPermissionState,
  );
  const setPushTokens = usePushRegistrationStore((state) => state.setPushTokens);
  const setRegistrationError = usePushRegistrationStore(
    (state) => state.setRegistrationError,
  );
  const clearRegistrationError = usePushRegistrationStore(
    (state) => state.clearRegistrationError,
  );
  const upsertRuntimeNotification = useNotificationsStore(
    (state) => state.upsertRuntimeNotification,
  );

  useEffect(() => {
    let mounted = true;

    async function syncPushPermissions() {
      const result = await registerForPushNotificationsAsync({
        promptIfNeeded: false,
      });

      if (!mounted) {
        return;
      }

      setPermissionState({
        permissionStatus: result.permissionStatus,
        canAskAgain: result.canAskAgain,
      });

      if (result.ok) {
        setPushTokens({
          expoPushToken: result.expoPushToken,
          nativePushToken: result.nativePushToken,
        });
        clearRegistrationError();
      } else {
        setRegistrationError(result.error);
      }
    }

    if (isAuthenticated && (orderUpdatesEnabled || promoAlertsEnabled)) {
      void syncPushPermissions();
    }

    if (!orderUpdatesEnabled) {
      void cancelScheduledOrderNotifications();
    }

    const receivedSubscription =
      Notifications.addNotificationReceivedListener((notification) => {
        upsertRuntimeNotification(buildRuntimeNotificationItem(notification));
      });

    const responseSubscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const notification = response.notification;
        upsertRuntimeNotification(buildRuntimeNotificationItem(notification));

        const route = getNotificationRoute(
          notification.request.content.data as Record<string, unknown> | undefined,
        );

        if (route) {
          router.push(route);
        }
      });

    const tokenSubscription = Notifications.addPushTokenListener((token) => {
      setPushTokens({
        expoPushToken: token.data,
        rotated: true,
      });
    });

    void Notifications.getLastNotificationResponseAsync().then((response) => {
      if (!mounted || !response) {
        return;
      }

      const route = getNotificationRoute(
        response.notification.request.content.data as Record<string, unknown> | undefined,
      );

      if (route) {
        router.push(route);
      }
    });

    return () => {
      mounted = false;
      receivedSubscription.remove();
      responseSubscription.remove();
      tokenSubscription.remove();
    };
  }, [
    isAuthenticated,
    orderUpdatesEnabled,
    promoAlertsEnabled,
    setPermissionState,
    setPushTokens,
    setRegistrationError,
    clearRegistrationError,
    upsertRuntimeNotification,
  ]);

  return null;
}
