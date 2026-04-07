import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { restaurantByIdMap } from "@/src/data/customer-home";
import { buildOrderFromCart } from "@/src/lib/checkout";
import { formatCurrency, formatDateTimeAmPm } from "@/src/lib/format";
import { getAddressMetaLine } from "@/src/lib/location";
import { useCartStore } from "@/src/store/cart-store";
import { useLocationStore } from "@/src/store/location-store";
import { useOrderStore } from "@/src/store/order-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";

export function BkashPaymentScreen() {
  const insets = useSafeAreaInsets();
  const restaurantId = useCartStore((state) => state.restaurantId);
  const items = useCartStore((state) => state.items);
  const pricing = useCartStore((state) => state.pricing);
  const cartNote = useCartStore((state) => state.cartNote);
  const clearCart = useCartStore((state) => state.clearCart);
  const activeAddress = useLocationStore((state) => state.activeAddress);
  const placeOrder = useOrderStore((state) => state.placeOrder);
  const [isSubmitting, setSubmitting] = useState(false);

  const restaurant = restaurantId ? restaurantByIdMap[restaurantId] : undefined;

  if (!restaurant || !items.length) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <View style={styles.emptyState}>
          <View style={styles.emptyIcon}>
            <Ionicons name="phone-portrait-outline" size={34} color={colors.rose} />
          </View>
          <Text style={styles.emptyTitle}>No bKash payment to confirm</Text>
          <Text style={styles.emptySubtitle}>
            Go back to checkout, add items, and choose bKash to continue here.
          </Text>
          <Pressable
            style={styles.emptyButton}
            onPress={() => {
              router.replace("/checkout");
            }}
          >
            <Text style={styles.emptyButtonText}>Back to checkout</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const currentRestaurant = restaurant;

  async function handleConfirmPayment() {
    if (isSubmitting) {
      return;
    }

    setSubmitting(true);

    const nextOrder = buildOrderFromCart({
      restaurant: currentRestaurant,
      items,
      pricing,
      paymentMethod: "bkash",
      address: activeAddress,
      note: cartNote,
    });

    placeOrder(nextOrder);
    clearCart();
    setSubmitting(false);
    router.replace({
      pathname: "/orders/[id]",
      params: { id: nextOrder.id, justPlaced: "1" },
    });
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 156 + Math.max(insets.bottom, 0) },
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
            <Text style={styles.kicker}>bKash</Text>
            <Text style={styles.title}>Confirm your payment</Text>
            <Text style={styles.subtitle}>
              Mock gateway for now, but the payment handoff should still feel real.
            </Text>
          </View>
        </View>

        <View style={styles.paymentHero}>
          <View style={styles.logoBubble}>
            <Text style={styles.logoText}>bKash</Text>
          </View>
          <Text style={styles.heroAmount}>{formatCurrency(pricing.total)}</Text>
          <Text style={styles.heroMeta}>
            Charging for {currentRestaurant.name} • {formatDateTimeAmPm(new Date().toISOString())}
          </Text>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Payment source</Text>
          <View style={styles.infoRow}>
            <View style={styles.infoIconWrap}>
              <Ionicons name="phone-portrait-outline" size={18} color={colors.ink} />
            </View>
            <View style={styles.infoCopy}>
              <Text style={styles.infoLabel}>bKash personal wallet</Text>
              <Text style={styles.infoValue}>01712 ••• ••89</Text>
            </View>
          </View>
          <View style={styles.infoRow}>
            <View style={styles.infoIconWrap}>
              <Ionicons name="storefront-outline" size={18} color={colors.ink} />
            </View>
            <View style={styles.infoCopy}>
              <Text style={styles.infoLabel}>Merchant</Text>
              <Text style={styles.infoValue}>{currentRestaurant.name}</Text>
            </View>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Delivery destination</Text>
          <View style={styles.infoRow}>
            <View style={styles.infoIconWrap}>
              <Ionicons name="location-outline" size={18} color={colors.ink} />
            </View>
            <View style={styles.infoCopy}>
              <Text style={styles.infoLabel}>{activeAddress.label}</Text>
              <Text style={styles.infoValue}>{activeAddress.addressLine}</Text>
              <Text style={styles.infoMeta}>{getAddressMetaLine(activeAddress)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Payment breakdown</Text>
          <SummaryRow label="Food subtotal" value={formatCurrency(pricing.subtotal)} />
          <SummaryRow label="Delivery fee" value={formatCurrency(pricing.deliveryFee)} />
          <SummaryRow
            label="Discount"
            value={`- ${formatCurrency(pricing.discount)}`}
            highlight={pricing.discount > 0}
          />
          <View style={styles.divider} />
          <SummaryRow label="Total to pay" value={formatCurrency(pricing.total)} strong />
        </View>

        <View style={styles.noticeCard}>
          <Ionicons name="shield-checkmark-outline" size={18} color={colors.coral} />
          <Text style={styles.noticeText}>
            This is a mock bKash step for now. Later we can replace it with the real gateway handoff.
          </Text>
        </View>
      </ScrollView>

      <View
        style={[
          styles.footerWrap,
          {
            paddingBottom: Math.max(insets.bottom, 12),
          },
        ]}
      >
        <View style={styles.footerCard}>
          <View style={styles.footerCopy}>
            <Text style={styles.footerLabel}>Pay with bKash</Text>
            <Text style={styles.footerAmount}>{formatCurrency(pricing.total)}</Text>
          </View>
          <Pressable
            style={[styles.confirmButton, isSubmitting && styles.confirmButtonDisabled]}
            disabled={isSubmitting}
            onPress={() => {
              void handleConfirmPayment();
            }}
          >
            <Text style={styles.confirmButtonText}>Confirm payment</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

function SummaryRow({
  label,
  value,
  highlight = false,
  strong = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  strong?: boolean;
}) {
  return (
    <View style={styles.summaryRow}>
      <Text
        style={[
          styles.summaryLabel,
          highlight && styles.summaryHighlight,
          strong && styles.summaryStrong,
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          styles.summaryValue,
          highlight && styles.summaryHighlight,
          strong && styles.summaryStrong,
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.shell },
  content: { gap: spacing.lg, paddingBottom: spacing.xxxl },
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
  headerCopy: { flex: 1, gap: 2 },
  kicker: {
    ...typography.caption,
    color: colors.rose,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  title: { ...typography.display, color: colors.ink },
  subtitle: { ...typography.body, color: colors.muted },
  paymentHero: {
    marginHorizontal: spacing.lg,
    padding: spacing.xl,
    borderRadius: radius.xxl,
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: "#FFE6F0",
    ...shadows.card,
  },
  logoBubble: {
    minWidth: 112,
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  logoText: {
    ...typography.title,
    color: colors.rose,
  },
  heroAmount: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: "800",
    color: colors.ink,
  },
  heroMeta: {
    ...typography.body,
    color: colors.muted,
    textAlign: "center",
  },
  sectionCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    gap: spacing.md,
    ...shadows.soft,
  },
  sectionTitle: {
    ...typography.title,
    color: colors.ink,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  infoIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  infoCopy: { flex: 1, gap: 2 },
  infoLabel: { ...typography.label, color: colors.ink },
  infoValue: { ...typography.body, color: colors.ink },
  infoMeta: { ...typography.small, color: colors.muted },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  summaryLabel: { ...typography.body, color: colors.muted },
  summaryValue: { ...typography.body, color: colors.ink },
  summaryHighlight: { color: colors.success },
  summaryStrong: { ...typography.label, color: colors.ink },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 2 },
  noticeCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: "#FFF1E8",
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  noticeText: {
    ...typography.small,
    color: colors.ink,
    flex: 1,
  },
  footerWrap: { position: "absolute", left: spacing.lg, right: spacing.lg, bottom: 0 },
  footerCard: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.xxl,
    backgroundColor: colors.rose,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    ...shadows.card,
  },
  footerCopy: { flex: 1, gap: 2 },
  footerLabel: { ...typography.small, color: "rgba(255,255,255,0.82)" },
  footerAmount: { ...typography.title, color: colors.surface },
  confirmButton: {
    minWidth: 154,
    height: 46,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  confirmButtonDisabled: { opacity: 0.7 },
  confirmButtonText: { ...typography.label, color: colors.rose },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  emptyIcon: {
    width: 88,
    height: 88,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFE8F0",
    ...shadows.card,
  },
  emptyTitle: { ...typography.title, color: colors.ink, textAlign: "center" },
  emptySubtitle: {
    ...typography.body,
    color: colors.muted,
    textAlign: "center",
    maxWidth: 320,
  },
  emptyButton: {
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ink,
  },
  emptyButtonText: { ...typography.label, color: colors.surface },
});
