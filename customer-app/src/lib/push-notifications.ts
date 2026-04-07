import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export const ORDER_UPDATES_CHANNEL_ID = "order-updates";

export type NotificationRoute =
  | "/support"
  | "/notifications"
  | "/(tabs)/profile"
  | { pathname: "/orders/[id]"; params: { id: string } }
  | { pathname: "/orders/[id]/tracking"; params: { id: string } };

export async function configureNotificationChannel() {
  if (Device.osName !== "Android") {
    return;
  }

  await Notifications.setNotificationChannelAsync(ORDER_UPDATES_CHANNEL_ID, {
    name: "Order updates",
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 180, 120, 180],
    lightColor: "#F97352",
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    sound: "default",
  });
}

function getExpoProjectId() {
  return (
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId ??
    undefined
  );
}

export async function registerForPushNotificationsAsync({
  promptIfNeeded,
}: {
  promptIfNeeded: boolean;
}) {
  if (!Device.isDevice) {
    return {
      ok: false as const,
      permissionStatus: "denied" as const,
      canAskAgain: false,
      error: "Push notifications require a physical device.",
    };
  }

  await configureNotificationChannel();

  const existing = await Notifications.getPermissionsAsync();
  let finalStatus = existing.status;
  let canAskAgain = existing.canAskAgain;

  if (existing.status !== "granted" && promptIfNeeded) {
    const requested = await Notifications.requestPermissionsAsync();
    finalStatus = requested.status;
    canAskAgain = requested.canAskAgain;
  }

  if (finalStatus !== "granted") {
    return {
      ok: false as const,
      permissionStatus: finalStatus,
      canAskAgain,
      error:
        finalStatus === "denied"
          ? "Notifications are blocked for this app."
          : undefined,
    };
  }

  const projectId = getExpoProjectId();
  if (!projectId) {
    return {
      ok: false as const,
      permissionStatus: finalStatus,
      canAskAgain,
      error: "Missing Expo projectId. Add EAS project configuration before syncing tokens to backend.",
    };
  }

  const expoPushToken = (
    await Notifications.getExpoPushTokenAsync({
      projectId,
    })
  ).data;

  const nativePushTokenResponse = await Notifications.getDevicePushTokenAsync();
  const nativePushToken =
    typeof nativePushTokenResponse.data === "string"
      ? nativePushTokenResponse.data
      : JSON.stringify(nativePushTokenResponse.data);

  return {
    ok: true as const,
    permissionStatus: finalStatus,
    canAskAgain,
    expoPushToken,
    nativePushToken,
  };
}

export function getNotificationRoute(
  data: Record<string, unknown> | undefined,
): NotificationRoute | undefined {
  if (!data) {
    return undefined;
  }

  if (typeof data.url === "string") {
    if (data.url === "/support") return "/support";
    if (data.url === "/notifications") return "/notifications";
    if (data.url === "/(tabs)/profile") return "/(tabs)/profile";
  }

  if (data.screen === "order-details" && typeof data.orderId === "string") {
    return { pathname: "/orders/[id]", params: { id: data.orderId } };
  }

  if (data.screen === "order-tracking" && typeof data.orderId === "string") {
    return { pathname: "/orders/[id]/tracking", params: { id: data.orderId } };
  }

  if (data.screen === "support") {
    return "/support";
  }

  if (data.screen === "profile") {
    return "/(tabs)/profile";
  }

  if (data.screen === "notifications") {
    return "/notifications";
  }

  return undefined;
}

export function getNotificationCategory(
  rawCategory: unknown,
): "order" | "promo" | "system" {
  if (rawCategory === "order" || rawCategory === "promo" || rawCategory === "system") {
    return rawCategory;
  }

  return "system";
}

export function buildRuntimeNotificationItem(
  notification: Notifications.Notification,
) {
  const data =
    notification.request.content.data &&
    typeof notification.request.content.data === "object"
      ? (notification.request.content.data as Record<string, unknown>)
      : undefined;

  return {
    id: notification.request.identifier,
    title: notification.request.content.title ?? "New notification",
    subtitle:
      notification.request.content.body ?? "A fresh update just reached your app.",
    time: "Just now",
    category: getNotificationCategory(data?.category),
    route: getNotificationRoute(data),
  };
}
