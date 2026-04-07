import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { FeedbackStateCard } from "@/src/components/ui/feedback-state-card";
import { formatCurrency, formatDateTimeAmPm } from "@/src/lib/format";
import {
  isOrderActive,
  isOrderCancelled,
  orderStatusMeta,
} from "@/src/lib/orders";
import { useOrderStore } from "@/src/store/order-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";
import type { Order } from "@/src/types/models";

export function OrdersScreen() {
  const orders = useOrderStore((state) => state.orders);
  const activeOrders = orders.filter((order) => isOrderActive(order.status));
  const historyOrders = orders.filter((order) => order.status === "delivered");
  const cancelledOrders = orders.filter((order) => isOrderCancelled(order.status));

  if (!orders.length) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <View style={styles.emptyState}>
          <FeedbackStateCard
            icon="receipt-outline"
            title="No orders yet"
            subtitle="Once you place an order, live status and history will show up here."
            primaryActionLabel="Browse restaurants"
            onPrimaryAction={() => {
              router.push("/(tabs)/browse");
            }}
            tone="cool"
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <Text style={styles.kicker}>Orders</Text>
          <Text style={styles.title}>Track your orders</Text>
          <Text style={styles.subtitle}>
            Live orders stay first, with your past orders right below.
          </Text>
          <View style={styles.statRow}>
            <InfoPill
              icon="flash-outline"
              label="Active"
              value={`${activeOrders.length}`}
              tint="#FFE9F1"
            />
            <InfoPill
              icon="checkmark-done-outline"
              label="Delivered"
              value={`${historyOrders.length}`}
              tint="#EAF7EE"
            />
          </View>
        </View>

        {activeOrders.length ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Active orders</Text>
            <View style={styles.cardList}>
              {activeOrders.map((order) => (
                <OrderCard key={order.id} order={order} />
              ))}
            </View>
          </View>
        ) : null}

        {historyOrders.length ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Past orders</Text>
            <View style={styles.cardList}>
              {historyOrders.map((order) => (
                <OrderCard key={order.id} order={order} />
              ))}
            </View>
          </View>
        ) : null}

        {cancelledOrders.length ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Cancelled orders</Text>
            <View style={styles.cardList}>
              {cancelledOrders.map((order) => (
                <OrderCard key={order.id} order={order} />
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function OrderCard({ order }: { order: Order }) {
  const status = orderStatusMeta[order.status];
  const isActive = isOrderActive(order.status);
  const isCancelled = isOrderCancelled(order.status);

  return (
    <Pressable
      style={[styles.orderCard, isActive && styles.orderCardActive]}
      onPress={() => {
        router.push({
          pathname: "/orders/[id]",
          params: { id: order.id },
        });
      }}
    >
      {isActive ? <View style={styles.activeCardTopAccent} /> : null}

      <View style={styles.orderTopRow}>
        <View style={styles.orderCopy}>
          {isActive ? (
            <View style={styles.activeNowPill}>
              <Ionicons name="radio-outline" size={13} color={colors.rose} />
              <Text style={styles.activeNowText}>Live order</Text>
            </View>
          ) : null}
          <Text style={styles.orderRestaurant}>{order.restaurantName}</Text>
          <Text style={styles.orderMeta}>{formatDateTimeAmPm(order.placedAt)}</Text>
        </View>
        <View
          style={[styles.statusPill, { backgroundColor: `${status.color}20` }]}
        >
          <Text style={[styles.statusPillText, { color: status.color }]}>
            {status.label}
          </Text>
        </View>
      </View>

      <View style={styles.orderItemsWrap}>
        {order.items.slice(0, 3).map((item) => (
          <Text key={item.id} style={styles.orderItemLine}>
            {item.quantity} x {item.name}
          </Text>
        ))}
        {order.items.length > 3 ? (
          <Text style={styles.orderMoreItems}>
            +{order.items.length - 3} more items
          </Text>
        ) : null}
      </View>

      <View style={styles.orderBottomRow}>
        <View style={styles.orderBottomLeft}>
          {isActive ? (
            <Pressable
              style={styles.trackLivePill}
              onPress={() => {
                router.push({
                  pathname: "/orders/[id]/tracking",
                  params: { id: order.id },
                });
              }}
            >
              <Ionicons name="radio-outline" size={14} color={colors.rose} />
              <Text style={styles.trackLiveText}>Track live</Text>
            </Pressable>
          ) : (
            <View style={styles.orderAddressWrap}>
              <Ionicons name="location-outline" size={15} color={colors.muted} />
              <Text style={styles.orderAddress} numberOfLines={1}>
                {order.address.addressLine}
              </Text>
            </View>
          )}

          {isActive ? (
            <Text style={styles.orderAddress} numberOfLines={1}>
              {order.address.addressLine}
            </Text>
          ) : isCancelled && order.cancellationReason ? (
            <Text style={styles.orderAddress} numberOfLines={2}>
              {order.cancellationReason}
            </Text>
          ) : null}
        </View>
        <View style={styles.orderTotalWrap}>
          <Text style={styles.orderTotal}>{formatCurrency(order.pricing.total)}</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.muted} />
        </View>
      </View>
    </Pressable>
  );
}

function InfoPill({
  icon,
  label,
  value,
  tint,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  tint: string;
}) {
  return (
    <View style={[styles.infoPill, { backgroundColor: tint }]}>
      <View style={styles.infoPillTopRow}>
        <Ionicons name={icon} size={13} color={colors.ink} />
        <Text style={styles.infoPillLabel}>{label}</Text>
      </View>
      <Text style={styles.infoPillValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.shell },
  content: { paddingBottom: spacing.xxxl, gap: spacing.xl },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.xs },
  kicker: {
    ...typography.caption,
    color: colors.sky,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  title: { ...typography.display, color: colors.ink },
  subtitle: { ...typography.body, color: colors.muted, maxWidth: "92%" },
  statRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  infoPill: {
    flex: 1,
    minHeight: 70,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    justifyContent: "center",
  },
  infoPillTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  infoPillLabel: { ...typography.small, color: colors.muted },
  infoPillValue: { ...typography.label, color: colors.ink },
  section: { gap: spacing.md },
  sectionTitle: {
    ...typography.title,
    color: colors.ink,
    paddingHorizontal: spacing.lg,
  },
  cardList: { paddingHorizontal: spacing.lg, gap: spacing.md },
  orderCard: {
    position: "relative",
    padding: spacing.lg,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    gap: spacing.md,
    ...shadows.soft,
  },
  orderCardActive: {
    backgroundColor: "#FFF8F2",
    borderWidth: 1.5,
    borderColor: "#FFD7C3",
    shadowColor: "rgba(255, 122, 89, 0.24)",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 1,
    shadowRadius: 22,
    elevation: 8,
  },
  activeCardTopAccent: {
    position: "absolute",
    top: 0,
    left: 18,
    right: 18,
    height: 4,
    borderBottomLeftRadius: radius.full,
    borderBottomRightRadius: radius.full,
    backgroundColor: colors.coral,
  },
  orderTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  orderCopy: { flex: 1, gap: 3 },
  activeNowPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: "#FFE8F0",
    marginBottom: 4,
  },
  activeNowText: {
    ...typography.caption,
    color: colors.rose,
  },
  orderRestaurant: { ...typography.title, color: colors.ink },
  orderMeta: { ...typography.small, color: colors.muted },
  statusPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  statusPillText: { ...typography.caption },
  orderItemsWrap: { gap: 4 },
  orderItemLine: { ...typography.body, color: colors.ink },
  orderMoreItems: { ...typography.small, color: colors.muted },
  orderBottomRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  orderBottomLeft: {
    flex: 1,
    gap: spacing.xs,
  },
  orderAddressWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  orderAddress: { ...typography.small, color: colors.muted, flex: 1 },
  trackLivePill: {
    alignSelf: "flex-start",
    minHeight: 32,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: "#FFE8F0",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  trackLiveText: {
    ...typography.small,
    color: colors.rose,
  },
  orderTotalWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  orderTotal: { ...typography.label, color: colors.ink },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
  },
});
