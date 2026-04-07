import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import LottieView from "lottie-react-native";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { FeedbackStateCard } from "@/src/components/ui/feedback-state-card";
import { LiveOrderMap } from "@/src/components/orders/live-order-map";
import { restaurantByIdMap } from "@/src/data/customer-home";
import { formatDateTimeAmPm, formatEta } from "@/src/lib/format";
import {
  getOrderProgress,
  getRemainingEtaMinutes,
  getOrderCancellationSupportCopy,
  orderStatusMeta,
} from "@/src/lib/orders";
import { useNetworkStore } from "@/src/store/network-store";
import { useOrderStore } from "@/src/store/order-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";

const riderProfiles = {
  "restaurant-green-bowl": {
    name: "Arif",
    vehicle: "Cycle rider",
    accentColor: "#DDF6EE",
    icon: "bicycle-outline" as const,
  },
  "restaurant-burger-lab": {
    name: "Nadia",
    vehicle: "Scooter rider",
    accentColor: "#FFE8F0",
    icon: "rocket-outline" as const,
  },
  fallback: {
    name: "Siam",
    vehicle: "Delivery rider",
    accentColor: "#EAF1FF",
    icon: "bicycle-outline" as const,
  },
};

export function OrderLiveTrackingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const networkStatus = useNetworkStore((state) => state.status);
  const orders = useOrderStore((state) => state.orders);
  const order = orders.find((item) => item.id === id);
  const restaurant = order ? restaurantByIdMap[order.restaurantId] : undefined;

  if (!order || !restaurant) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <View style={styles.emptyState}>
          <FeedbackStateCard
            icon="map-outline"
            title="Tracking not available"
            subtitle="We could not match this order to a live tracking view. Go back to orders and try again."
            primaryActionLabel="Back to orders"
            onPrimaryAction={() => {
              router.replace("/(tabs)/orders");
            }}
            tone="cool"
          />
        </View>
      </SafeAreaView>
    );
  }

  const riderProfile =
    riderProfiles[order.restaurantId as keyof typeof riderProfiles] ??
    riderProfiles.fallback;
  const orderProgress = getOrderProgress(order.status);
  const remainingEtaMinutes = getRemainingEtaMinutes(
    order.status,
    restaurant.estimatedDeliveryTimeMinutes,
  );
  const estimatedArrivalDate = new Date(
    new Date(order.placedAt).getTime() + remainingEtaMinutes * 60 * 1000,
  );
  const preparingWindowStartMinutes = Math.max(5, remainingEtaMinutes - 3);
  const preparingWindowEndMinutes = Math.max(
    preparingWindowStartMinutes + 3,
    remainingEtaMinutes + 4,
  );
  const shouldShowLiveMap = order.status === "picked_up";
  const trackingState = (() => {
    switch (order.status) {
      case "placed":
        return {
          title: "Order placed",
          subtitle:
            "The restaurant has your order. Live map will start once a rider is assigned and picks it up.",
          icon: "receipt-outline" as const,
          tint: "#FFE8F0",
          accent: colors.rose,
        };
      case "confirmed":
        return {
          title: "Restaurant confirmed",
          subtitle:
            "Your food is in the queue. We will show rider movement here after pickup.",
          icon: "checkmark-done-circle-outline" as const,
          tint: "#EAF2FF",
          accent: colors.sky,
        };
      case "preparing":
        return {
          title: "Preparing your food",
          subtitle:
            "The kitchen is wrapping things up. This screen will turn into live tracking once pickup starts.",
          icon: "restaurant-outline" as const,
          tint: "#FFF4DE",
          accent: colors.amber,
        };
      case "delivered":
        return {
          title: "Delivered successfully",
          subtitle: "This order already reached your address.",
          icon: "checkmark-circle" as const,
          tint: "#EFFAF5",
          accent: colors.success,
        };
      case "cancelled_by_user":
        return {
          title: "You cancelled this order",
          subtitle: [
            order.cancellationReason ??
              "This order was cancelled before the restaurant accepted it.",
            getOrderCancellationSupportCopy(order.status, order.paymentMethod),
          ]
            .filter(Boolean)
            .join(" "),
          icon: "close-circle-outline" as const,
          tint: "#F5F5F5",
          accent: colors.muted,
        };
      case "cancelled_by_restaurant":
        return {
          title: "Restaurant cancelled this order",
          subtitle: [
            order.cancellationReason ??
              "The restaurant could not accept this order.",
            getOrderCancellationSupportCopy(order.status, order.paymentMethod),
          ]
            .filter(Boolean)
            .join(" "),
          icon: "storefront-outline" as const,
          tint: "#FFF2ED",
          accent: colors.coral,
        };
      default:
        return null;
    }
  })();

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: spacing.xxxl + Math.max(insets.bottom, 20) },
        ]}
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

          <View style={styles.headerCopy}>
            <Text style={styles.kicker}>Live tracking</Text>
            <Text style={styles.title}>{restaurant.name}</Text>
            <Text style={styles.subtitle}>
              Order #{order.id.replace("order-", "").slice(0, 8).toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryTopRow}>
            <Image
              source={restaurant.logo}
              style={styles.logo}
              contentFit="cover"
              transition={100}
              cachePolicy="memory-disk"
            />

            <View style={styles.summaryCopy}>
              <View
                style={[
                  styles.statusPill,
                  {
                    backgroundColor: `${orderStatusMeta[order.status].color}18`,
                  },
                ]}
              >
                <Ionicons
                  name={orderStatusMeta[order.status].icon}
                  size={14}
                  color={orderStatusMeta[order.status].color}
                />
                <Text
                  style={[
                    styles.statusPillText,
                    { color: orderStatusMeta[order.status].color },
                  ]}
                >
                  {orderStatusMeta[order.status].label}
                </Text>
              </View>
              <Text style={styles.summaryMeta}>
                Placed {formatDateTimeAmPm(order.placedAt)}
              </Text>
            </View>
          </View>

          <View style={styles.metricRow}>
            <View style={styles.metricPill}>
              <Text style={styles.metricValue}>
                {order.status === "delivered"
                  ? orderStatusMeta[order.status].label
                  : formatDateTimeAmPm(estimatedArrivalDate.toISOString())}
              </Text>
              <Text style={styles.metricLabel}>
                {order.status === "delivered" ? "Status" : "Estimated arrival"}
              </Text>
            </View>
            <View style={styles.metricPill}>
              <Text style={styles.metricValue}>
                {order.status === "delivered"
                  ? "0 min"
                  : formatEta(remainingEtaMinutes)}
              </Text>
              <Text style={styles.metricLabel}>Time left</Text>
            </View>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.max(10, Math.round(orderProgress * 100))}%`,
                  backgroundColor:
                    order.status === "delivered" ? colors.success : colors.rose,
                },
              ]}
            />
          </View>
        </View>

        {networkStatus !== "online" ? (
          <View
            style={[
              styles.networkHint,
              networkStatus === "offline"
                ? styles.networkHintOffline
                : styles.networkHintUnstable,
            ]}
          >
            <Ionicons
              name={
                networkStatus === "offline"
                  ? "cloud-offline-outline"
                  : "cellular-outline"
              }
              size={18}
              color={networkStatus === "offline" ? colors.coral : colors.warning}
            />
            <View style={styles.networkHintCopy}>
              <Text style={styles.networkHintTitle}>
                {networkStatus === "offline"
                  ? "Live tracking paused"
                  : "Connection looks weak"}
              </Text>
              <Text style={styles.networkHintSubtitle}>
                {networkStatus === "offline"
                  ? "Map movement and rider updates will resume after you reconnect."
                  : "Map movement may lag for a short while."}
              </Text>
            </View>
          </View>
        ) : null}

        <View style={styles.trackingCard}>
          {shouldShowLiveMap ? (
            <LiveOrderMap
              customerLocation={order.address.location}
              restaurantLocation={restaurant.location}
              status={order.status}
              riderAccentColor={riderProfile.accentColor}
              riderName={riderProfile.name}
              riderVehicleIcon={riderProfile.icon}
            />
          ) : order.status === "placed" ? (
            <View style={styles.waitingCard}>
              <View style={styles.waitingGlow} />
              <View style={styles.waitingHeader}>
                <View style={styles.waitingKicker}>
                  <Ionicons
                    name="time-outline"
                    size={14}
                    color={colors.sky}
                  />
                  <Text style={styles.waitingKickerText}>
                    Waiting for restaurant confirmation
                  </Text>
                </View>
                <Text style={styles.waitingSubtitle}>
                  The restaurant is reviewing your order now.
                </Text>
              </View>

              <LottieView
                autoPlay
                loop
                source={require("../../assets/animations/waiting.json")}
                style={styles.waitingAnimation}
              />
            </View>
          ) : order.status === "confirmed" ? (
            <View style={styles.confirmedCard}>
              <View style={styles.confirmedGlow} />
              <View style={styles.confirmedHeader}>
                <View style={styles.confirmedKicker}>
                  <Ionicons
                    name="checkmark-done-circle-outline"
                    size={14}
                    color={colors.sky}
                  />
                  <Text style={styles.confirmedKickerText}>
                    Restaurant confirmed your order
                  </Text>
                </View>
                <Text style={styles.confirmedSubtitle}>
                  The kitchen has queued your items and cooking will begin right
                  away.
                </Text>
              </View>

              <View style={styles.confirmedBadgeWrap}>
                <View style={styles.confirmedBadge}>
                  <Ionicons
                    name="restaurant-outline"
                    size={26}
                    color={colors.sky}
                  />
                </View>
              </View>

              <View style={styles.confirmedMetaCard}>
                <Text style={styles.confirmedMetaValue}>
                  {Math.max(remainingEtaMinutes - 2, 4)}-{remainingEtaMinutes} min
                </Text>
                <Text style={styles.confirmedMetaLabel}>
                  Estimated prep starts now
                </Text>
              </View>
            </View>
          ) : order.status === "preparing" ? (
            <View style={styles.preparingCard}>
              <View style={styles.preparingGlow} />
              <View style={styles.preparingHeader}>
                <View style={styles.preparingKicker}>
                  <Ionicons
                    name="sparkles-outline"
                    size={14}
                    color={colors.amber}
                  />
                  <Text style={styles.preparingKickerText}>
                    Your order is preparing
                  </Text>
                </View>
              </View>

              <LottieView
                autoPlay
                loop
                source={require("../../assets/animations/Preparing_food.json")}
                style={styles.preparingAnimation}
              />

              <View style={styles.preparingTimeCard}>
                <Text style={styles.preparingTimeRange}>
                  {preparingWindowStartMinutes}-{preparingWindowEndMinutes} min
                </Text>
              </View>
            </View>
          ) : trackingState ? (
            <View
              style={[
                styles.stateCard,
                { backgroundColor: trackingState.tint },
              ]}
            >
              <View
                style={[
                  styles.stateIconWrap,
                  { backgroundColor: `${trackingState.accent}18` },
                ]}
              >
                <Ionicons
                  name={trackingState.icon}
                  size={20}
                  color={trackingState.accent}
                />
              </View>
              <View style={styles.stateCopy}>
                <Text style={styles.stateTitle}>{trackingState.title}</Text>
                <Text style={styles.stateSubtitle}>
                  {trackingState.subtitle}
                </Text>
              </View>
            </View>
          ) : null}
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Ionicons
              name="bag-handle-outline"
              size={16}
              color={colors.coral}
            />
            <View style={styles.infoCopy}>
              <Text style={styles.infoLabel}>Pickup point</Text>
              <Text style={styles.infoValue}>{restaurant.name}</Text>
              <Text style={styles.infoMeta}>{restaurant.address}</Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <Ionicons
              name={
                order.status === "picked_up" || order.status === "delivered"
                  ? riderProfile.icon
                  : "time-outline"
              }
              size={16}
              color={
                order.status === "picked_up" || order.status === "delivered"
                  ? colors.ink
                  : colors.amber
              }
            />
            <View style={styles.infoCopy}>
              <Text style={styles.infoLabel}>Rider</Text>
              <Text style={styles.infoValue}>
                {order.status === "picked_up" || order.status === "delivered"
                  ? `${riderProfile.name} - ${riderProfile.vehicle}`
                  : order.status === "cancelled_by_restaurant"
                    ? "No rider was assigned"
                  : "Waiting for assignment"}
              </Text>
              <Text style={styles.infoMeta}>
                {order.status === "picked_up" || order.status === "delivered"
                  ? "Live rider details are shown here."
                  : order.status === "cancelled_by_restaurant"
                    ? "The restaurant cancelled this order before pickup."
                  : "A rider will appear here once the food is ready."}
              </Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="home-outline" size={16} color={colors.rose} />
            <View style={styles.infoCopy}>
              <Text style={styles.infoLabel}>Dropping to</Text>
              <Text style={styles.infoValue}>{order.address.label}</Text>
              <Text style={styles.infoMeta}>{order.address.addressLine}</Text>
            </View>
          </View>
        </View>

        <Pressable
          style={styles.secondaryButton}
          onPress={() => {
            router.push({
              pathname: "/orders/[id]",
              params: { id: order.id },
            });
          }}
        >
          <Ionicons name="receipt-outline" size={16} color={colors.ink} />
          <Text style={styles.secondaryButtonText}>Back to order details</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.shell,
  },
  content: {
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    flexDirection: "row",
    gap: spacing.md,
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
  headerCopy: {
    flex: 1,
    gap: 2,
  },
  kicker: {
    ...typography.caption,
    color: colors.coral,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  title: {
    ...typography.display,
    color: colors.ink,
    fontSize: 28,
    lineHeight: 34,
  },
  subtitle: {
    ...typography.small,
    color: colors.muted,
  },
  summaryCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    gap: spacing.md,
    ...shadows.card,
  },
  summaryTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
  },
  summaryCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  statusPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  statusPillText: {
    ...typography.caption,
  },
  summaryMeta: {
    ...typography.body,
    color: colors.muted,
  },
  metricRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  metricPill: {
    flex: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
    gap: 2,
  },
  metricValue: {
    ...typography.small,
    color: colors.ink,
  },
  metricLabel: {
    ...typography.caption,
    color: colors.muted,
  },
  progressTrack: {
    height: 10,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: radius.full,
  },
  networkHint: {
    marginHorizontal: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  networkHintOffline: {
    backgroundColor: "#FFF2ED",
    borderColor: "#FFD7C7",
  },
  networkHintUnstable: {
    backgroundColor: "#FFF6E3",
    borderColor: "#F6DFC0",
  },
  networkHintCopy: {
    flex: 1,
    gap: 2,
  },
  networkHintTitle: {
    ...typography.label,
    color: colors.ink,
  },
  networkHintSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  trackingCard: {
    marginHorizontal: spacing.lg,
    borderRadius: radius.xxl,
    overflow: "hidden",
  },
  preparingCard: {
    position: "relative",
    minHeight: 340,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    borderRadius: radius.xxl,
    backgroundColor: "#FFF5EA",
    overflow: "hidden",
    alignItems: "center",
    gap: spacing.md,
    ...shadows.card,
  },
  waitingCard: {
    position: "relative",
    minHeight: 320,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    borderRadius: radius.xxl,
    backgroundColor: "#F3F7FF",
    overflow: "hidden",
    alignItems: "center",
    gap: spacing.md,
    ...shadows.card,
  },
  waitingGlow: {
    position: "absolute",
    top: -56,
    left: -22,
    width: 170,
    height: 170,
    borderRadius: radius.full,
    backgroundColor: "rgba(93, 139, 255, 0.18)",
  },
  waitingHeader: {
    alignItems: "center",
    gap: spacing.xs,
    zIndex: 1,
  },
  waitingKicker: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: "rgba(255, 255, 255, 0.78)",
  },
  waitingKickerText: {
    ...typography.caption,
    color: colors.sky,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  waitingSubtitle: {
    ...typography.body,
    color: colors.muted,
    textAlign: "center",
    maxWidth: 280,
  },
  waitingAnimation: {
    width: "100%",
    height: 190,
  },
  confirmedCard: {
    position: "relative",
    minHeight: 320,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    borderRadius: radius.xxl,
    backgroundColor: "#EEF4FF",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    ...shadows.card,
  },
  confirmedGlow: {
    position: "absolute",
    top: -50,
    right: -26,
    width: 170,
    height: 170,
    borderRadius: radius.full,
    backgroundColor: "rgba(93, 139, 255, 0.18)",
  },
  confirmedHeader: {
    alignItems: "center",
    gap: spacing.xs,
    zIndex: 1,
  },
  confirmedKicker: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: "rgba(255, 255, 255, 0.82)",
  },
  confirmedKickerText: {
    ...typography.caption,
    color: colors.sky,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  confirmedSubtitle: {
    ...typography.body,
    color: colors.muted,
    textAlign: "center",
    maxWidth: 280,
  },
  confirmedBadgeWrap: {
    width: 124,
    height: 124,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.75)",
    borderWidth: 1,
    borderColor: "rgba(93, 139, 255, 0.12)",
  },
  confirmedBadge: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(93, 139, 255, 0.14)",
  },
  confirmedMetaCard: {
    alignSelf: "stretch",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: "rgba(255, 255, 255, 0.88)",
    borderWidth: 1,
    borderColor: "rgba(93, 139, 255, 0.14)",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  confirmedMetaValue: {
    ...typography.title,
    color: colors.sky,
    fontSize: 22,
    lineHeight: 28,
  },
  confirmedMetaLabel: {
    ...typography.body,
    color: colors.ink,
  },
  preparingGlow: {
    position: "absolute",
    top: -48,
    right: -24,
    width: 180,
    height: 180,
    borderRadius: radius.full,
    backgroundColor: "rgba(255, 200, 87, 0.22)",
  },
  preparingHeader: {
    alignItems: "center",
    gap: spacing.xs,
    zIndex: 1,
  },
  preparingKicker: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: "rgba(255, 255, 255, 0.72)",
  },
  preparingKickerText: {
    ...typography.caption,
    color: colors.warning,
    textTransform: "uppercase",
    letterSpacing: 0.9,
  },
  preparingAnimation: {
    width: "100%",
    height: 170,
  },
  preparingTimeCard: {
    alignSelf: "stretch",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: "rgba(255, 255, 255, 0.88)",
    borderWidth: 1,
    borderColor: "#FFE0BC",
    alignItems: "center",
    justifyContent: "center",
  },
  preparingTimeRange: {
    ...typography.title,
    color: colors.coral,
    fontSize: 22,
    lineHeight: 28,
  },
  stateCard: {
    minHeight: 220,
    padding: spacing.xl,
    borderRadius: radius.xxl,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    ...shadows.soft,
  },
  stateIconWrap: {
    width: 54,
    height: 54,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  stateCopy: {
    alignItems: "center",
    gap: spacing.xs,
  },
  stateTitle: {
    ...typography.title,
    color: colors.ink,
    textAlign: "center",
  },
  stateSubtitle: {
    ...typography.body,
    color: colors.muted,
    textAlign: "center",
  },
  infoCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    gap: spacing.md,
    ...shadows.soft,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  infoCopy: {
    flex: 1,
    gap: 2,
  },
  infoLabel: {
    ...typography.caption,
    color: colors.coral,
    textTransform: "uppercase",
    letterSpacing: 0.7,
  },
  infoValue: {
    ...typography.small,
    color: colors.ink,
  },
  infoMeta: {
    ...typography.caption,
    color: colors.muted,
  },
  secondaryButton: {
    marginHorizontal: spacing.lg,
    minHeight: 52,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: spacing.xs,
    ...shadows.soft,
  },
  secondaryButtonText: {
    ...typography.label,
    color: colors.ink,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
  },
});
