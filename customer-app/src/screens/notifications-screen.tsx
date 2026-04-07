import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { FeedbackStateCard } from "@/src/components/ui/feedback-state-card";
import { orderStatusMeta } from "@/src/lib/orders";
import { requestAndSyncPushNotifications } from "@/src/lib/push-registration-actions";
import type { NotificationRoute } from "@/src/lib/push-notifications";
import { useNotificationsStore } from "@/src/store/notifications-store";
import { useOrderStore } from "@/src/store/order-store";
import { useProfileStore } from "@/src/store/profile-store";
import { usePushRegistrationStore } from "@/src/store/push-registration-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";
import type { OrderStatus } from "@/src/types/models";

type NotificationItem = {
  id: string;
  title: string;
  subtitle: string;
  time: string;
  icon: keyof typeof Ionicons.glyphMap;
  tint: string;
  route?: NotificationRoute;
  category: "order" | "promo" | "system";
};

const promoNotifications: NotificationItem[] = [
  {
    id: "promo-threshold-400",
    title: "Spend Tk 400, save Tk 50",
    subtitle:
      "Threshold deal is live on selected restaurants. One voucher at a time still applies.",
    time: "Today, 10:20 AM",
    icon: "pricetag-outline",
    tint: "#FFE9F1",
    category: "promo",
  },
  {
    id: "promo-bkash-weekend",
    title: "bKash checkout feels faster this weekend",
    subtitle:
      "Use your saved bKash preference for a smoother handoff from cart to payment.",
    time: "Yesterday, 7:35 PM",
    icon: "wallet-outline",
    tint: "#FFF1E8",
    category: "promo",
  },
];

const systemNotifications: NotificationItem[] = [
  {
    id: "system-support-ready",
    title: "Help center is ready whenever you need it",
    subtitle:
      "Track issues, refund help, and payment answers are now easier to reach from your profile.",
    time: "Today, 9:05 AM",
    icon: "chatbubble-ellipses-outline",
    tint: "#EAF2FF",
    route: "/support",
    category: "system",
  },
];

export function NotificationsScreen() {
  const orders = useOrderStore((state) => state.orders);
  const orderUpdatesEnabled = useProfileStore(
    (state) => state.orderUpdatesEnabled,
  );
  const promoAlertsEnabled = useProfileStore((state) => state.promoAlertsEnabled);
  const runtimeNotifications = useNotificationsStore(
    (state) => state.runtimeNotifications,
  );
  const readNotificationIds = useNotificationsStore(
    (state) => state.readNotificationIds,
  );
  const markAsRead = useNotificationsStore((state) => state.markAsRead);
  const markAllAsRead = useNotificationsStore((state) => state.markAllAsRead);
  const permissionStatus = usePushRegistrationStore(
    (state) => state.permissionStatus,
  );
  const canAskAgain = usePushRegistrationStore((state) => state.canAskAgain);
  const lastError = usePushRegistrationStore((state) => state.lastError);
  const expoPushToken = usePushRegistrationStore((state) => state.expoPushToken);
  const nativePushToken = usePushRegistrationStore((state) => state.nativePushToken);
  const [isRequestingPushAccess, setIsRequestingPushAccess] = useState(false);

  const orderNotifications = useMemo<NotificationItem[]>(
    () =>
      orders
        .slice()
        .sort(
          (left, right) =>
            new Date(right.placedAt).getTime() - new Date(left.placedAt).getTime(),
        )
        .slice(0, 4)
        .map<NotificationItem>((order) => {
          const statusMeta = orderStatusMeta[order.status];

          return {
            id: `order-${order.id}-${order.status}`,
            title: `${order.restaurantName} • ${statusMeta.shortLabel}`,
            subtitle:
              order.status === "delivered"
                ? "Your order reached the address successfully. You can rate it now."
                : statusMeta.description,
            time: formatNotificationTime(order.placedAt),
            icon: statusMeta.icon,
            tint: getOrderTint(order.status),
            route: {
              pathname: "/orders/[id]",
              params: { id: order.id },
            },
            category: "order",
          };
        }),
    [orders],
  );

  const runtimeFeedItems = useMemo<NotificationItem[]>(
    () =>
      runtimeNotifications.map((item) => ({
        ...item,
        icon: getNotificationIcon(item.category, item.route),
        tint: getNotificationTint(item.category),
      })),
    [runtimeNotifications],
  );

  const visibleNotifications = useMemo(() => {
    const items = [
      ...runtimeFeedItems,
      ...(orderUpdatesEnabled ? orderNotifications : []),
      ...(promoAlertsEnabled ? promoNotifications : []),
      ...systemNotifications,
    ];

    return items.filter(
      (item, index, list) =>
        list.findIndex((candidate) => candidate.id === item.id) === index,
    );
  }, [
    orderNotifications,
    orderUpdatesEnabled,
    promoAlertsEnabled,
    runtimeFeedItems,
  ]);

  const pushStatusCard = useMemo(() => {
    if (permissionStatus === "granted") {
      return {
        icon: "notifications" as const,
        title: "Push notifications are active",
        subtitle:
          expoPushToken || nativePushToken
            ? "Your device is ready for live order updates, rider alerts, and promo drops."
            : "Permission is on. Finish Expo project setup to sync this device token with backend later.",
        actionLabel: "Ready",
        actionKind: "ready" as const,
      };
    }

    if (permissionStatus === "denied" && !canAskAgain) {
      return {
        icon: "settings-outline" as const,
        title: "Notifications are blocked",
        subtitle:
          lastError ??
          "Open device settings to re-enable order updates and delivery alerts for this app.",
        actionLabel: "Open settings",
        actionKind: "settings" as const,
      };
    }

    return {
      icon: "notifications-outline" as const,
      title: "Turn on push notifications",
      subtitle:
        "Get rider pickup, delivery progress, and promo alerts without keeping the app open.",
      actionLabel: "Enable",
      actionKind: "enable" as const,
    };
  }, [
    canAskAgain,
    expoPushToken,
    lastError,
    nativePushToken,
    permissionStatus,
  ]);

  async function handlePushAction() {
    if (pushStatusCard.actionKind === "settings") {
      await Linking.openSettings();
      return;
    }

    if (pushStatusCard.actionKind === "ready") {
      return;
    }

    setIsRequestingPushAccess(true);

    try {
      const result = await requestAndSyncPushNotifications();

      if (!result.ok && result.permissionStatus === "denied" && !result.canAskAgain) {
        await Linking.openSettings();
      }
    } finally {
      setIsRequestingPushAccess(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => {
              router.back();
            }}
          >
            <Ionicons name="chevron-back" size={20} color={colors.ink} />
          </Pressable>

          <Text style={styles.headerTitle}>Notifications</Text>

          {visibleNotifications.length > 0 ? (
            <Pressable
              style={styles.markAllButton}
              onPress={() => {
                markAllAsRead(visibleNotifications.map((item) => item.id));
              }}
            >
              <Text style={styles.markAllText}>Mark all read</Text>
            </Pressable>
          ) : (
            <View style={styles.headerSpacer} />
          )}
        </View>

        <View style={styles.pushCard}>
          <View
            style={[
              styles.pushIconWrap,
              permissionStatus === "granted" && styles.pushIconWrapReady,
            ]}
          >
            <Ionicons
              name={pushStatusCard.icon}
              size={18}
              color={permissionStatus === "granted" ? colors.success : colors.ink}
            />
          </View>
          <View style={styles.pushCopy}>
            <Text style={styles.pushTitle}>{pushStatusCard.title}</Text>
            <Text style={styles.pushSubtitle}>{pushStatusCard.subtitle}</Text>
            {lastError && permissionStatus !== "denied" ? (
              <Text style={styles.pushHelper}>{lastError}</Text>
            ) : null}
          </View>
          <Pressable
            style={[
              styles.pushButton,
              pushStatusCard.actionKind === "ready" && styles.pushButtonReady,
            ]}
            onPress={() => {
              void handlePushAction();
            }}
            disabled={isRequestingPushAccess || pushStatusCard.actionKind === "ready"}
          >
            {isRequestingPushAccess ? (
              <ActivityIndicator size="small" color={colors.surface} />
            ) : (
              <Text
                style={[
                  styles.pushButtonText,
                  pushStatusCard.actionKind === "ready" &&
                    styles.pushButtonTextReady,
                ]}
              >
                {pushStatusCard.actionLabel}
              </Text>
            )}
          </Pressable>
        </View>

        {!orderUpdatesEnabled || !promoAlertsEnabled ? (
          <View style={styles.infoCard}>
            <View style={styles.infoIconWrap}>
              <Ionicons name="options-outline" size={18} color={colors.ink} />
            </View>
            <View style={styles.infoCopy}>
              <Text style={styles.infoTitle}>Some alerts are muted</Text>
              <Text style={styles.infoSubtitle}>
                {buildMutedText(orderUpdatesEnabled, promoAlertsEnabled)}
              </Text>
            </View>
            <Pressable
              style={styles.infoButton}
              onPress={() => {
                router.push("/alert-preferences");
              }}
            >
              <Text style={styles.infoButtonText}>Manage</Text>
            </Pressable>
          </View>
        ) : null}

        {visibleNotifications.length ? (
          <View style={styles.section}>
            <View style={styles.cardStack}>
              {visibleNotifications.map((item) => {
                const isUnread = !readNotificationIds.includes(item.id);

                return (
                  <Pressable
                    key={item.id}
                    style={[
                      styles.notificationCard,
                      isUnread && styles.notificationCardUnread,
                    ]}
                    onPress={() => {
                      markAsRead(item.id);
                      if (item.route) {
                        router.push(item.route);
                      }
                    }}
                  >
                    <View
                      style={[
                        styles.notificationIconWrap,
                        { backgroundColor: item.tint },
                      ]}
                    >
                      <Ionicons name={item.icon} size={18} color={colors.ink} />
                    </View>
                    <View style={styles.notificationCopy}>
                      <View style={styles.notificationTopRow}>
                        <Text style={styles.notificationTitle}>{item.title}</Text>
                        {isUnread ? <View style={styles.unreadDot} /> : null}
                      </View>
                      <Text style={styles.notificationSubtitle}>{item.subtitle}</Text>
                      <View style={styles.notificationMetaRow}>
                        <Text style={styles.notificationTime}>{item.time}</Text>
                        <Text style={styles.notificationCategory}>
                          {formatCategory(item.category)}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <FeedbackStateCard
              icon="notifications-off-outline"
              title="Your notification feed is quiet"
              subtitle="Turn alerts back on when you want order updates or promo drops to show up here."
              primaryActionLabel="Open alert settings"
              onPrimaryAction={() => {
                router.push("/alert-preferences");
              }}
              tone="warm"
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function formatNotificationTime(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60)));

  if (diffHours < 1) {
    return "Just now";
  }

  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }

  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function getOrderTint(status: OrderStatus) {
  switch (status) {
    case "placed":
      return "#FFE9F1";
    case "confirmed":
      return "#EAF2FF";
    case "preparing":
      return "#FFF5D9";
    case "picked_up":
      return "#E7FFF6";
    case "delivered":
      return "#EAF7EE";
    default:
      return "#FFF3E9";
  }
}

function getNotificationIcon(
  category: NotificationItem["category"],
  route?: NotificationItem["route"],
) {
  if (typeof route === "object" && route.pathname === "/orders/[id]/tracking") {
    return "navigate-outline";
  }

  switch (category) {
    case "order":
      return "receipt-outline";
    case "promo":
      return "pricetag-outline";
    case "system":
      return "sparkles-outline";
    default:
      return "notifications-outline";
  }
}

function getNotificationTint(category: NotificationItem["category"]) {
  switch (category) {
    case "order":
      return "#EAF2FF";
    case "promo":
      return "#FFF1E8";
    case "system":
      return "#EEF7F1";
    default:
      return colors.surfaceMuted;
  }
}

function formatCategory(category: NotificationItem["category"]) {
  switch (category) {
    case "order":
      return "Order update";
    case "promo":
      return "Promo";
    case "system":
      return "App update";
    default:
      return category;
  }
}

function buildMutedText(orderUpdatesEnabled: boolean, promoAlertsEnabled: boolean) {
  if (!orderUpdatesEnabled && !promoAlertsEnabled) {
    return "Order updates and promo alerts are both turned off right now.";
  }

  if (!orderUpdatesEnabled) {
    return "Order progress alerts are off, so only promos and app updates will appear.";
  }

  return "Promo alerts are off, so only order updates and app updates will appear.";
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.shell,
  },
  content: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
  },
  header: {
    paddingHorizontal: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  headerTitle: {
    ...typography.title,
    color: colors.ink,
    flex: 1,
    textAlign: "center",
  },
  headerSpacer: {
    width: 74,
    height: 38,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  markAllButton: {
    minHeight: 38,
    minWidth: 74,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  markAllText: {
    ...typography.caption,
    color: colors.coral,
  },
  pushCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    ...shadows.soft,
  },
  pushIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  pushIconWrapReady: {
    backgroundColor: "#E8F7EF",
  },
  pushCopy: {
    flex: 1,
    gap: 2,
  },
  pushTitle: {
    ...typography.label,
    color: colors.ink,
  },
  pushSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  pushHelper: {
    ...typography.caption,
    color: colors.warning,
    marginTop: 2,
  },
  pushButton: {
    minHeight: 38,
    minWidth: 88,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ink,
  },
  pushButtonReady: {
    backgroundColor: "#E8F7EF",
  },
  pushButtonText: {
    ...typography.caption,
    color: colors.surface,
  },
  pushButtonTextReady: {
    color: colors.success,
  },
  infoCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    ...shadows.soft,
  },
  infoIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  infoCopy: {
    flex: 1,
    gap: 2,
  },
  infoTitle: {
    ...typography.label,
    color: colors.ink,
  },
  infoSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  infoButton: {
    minHeight: 36,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF1E8",
  },
  infoButtonText: {
    ...typography.caption,
    color: colors.coral,
  },
  section: {
    gap: spacing.md,
  },
  cardStack: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  notificationCard: {
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    ...shadows.soft,
  },
  notificationCardUnread: {
    backgroundColor: "#FFF9F4",
    borderWidth: 1,
    borderColor: "#FFD8BE",
  },
  notificationIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  notificationCopy: {
    flex: 1,
    gap: 4,
  },
  notificationTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  notificationTitle: {
    ...typography.label,
    color: colors.ink,
    flex: 1,
  },
  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: radius.full,
    backgroundColor: colors.rose,
  },
  notificationSubtitle: {
    ...typography.body,
    color: colors.muted,
  },
  notificationMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  notificationTime: {
    ...typography.small,
    color: colors.muted,
  },
  notificationCategory: {
    ...typography.caption,
    color: colors.coral,
  },
  emptyCard: {
    marginHorizontal: spacing.lg,
    borderRadius: radius.xxl,
  },
});
