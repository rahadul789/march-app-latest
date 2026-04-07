import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { FeedbackStateCard } from "@/src/components/ui/feedback-state-card";
import { LocationSheet } from "@/src/components/location/location-sheet";
import {
  addOnGroupMap,
  menuItemMap,
  restaurantByIdMap,
  restaurantOfferMap,
  variantGroupMap,
} from "@/src/data/customer-home";
import { CURRENT_LOCATION_ID, getAddressMetaLine } from "@/src/lib/location";
import { buildOrderFromCart } from "@/src/lib/checkout";
import {
  formatCurrency,
  formatDeliveryFee,
  formatEta,
} from "@/src/lib/format";
import { useCartStore } from "@/src/store/cart-store";
import { useLocationStore } from "@/src/store/location-store";
import { useNetworkStore } from "@/src/store/network-store";
import { useOrderStore } from "@/src/store/order-store";
import { useProfileStore } from "@/src/store/profile-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";
import type { PaymentMethod } from "@/src/types/models";

const paymentOptions: {
  id: PaymentMethod;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  accentColor: string;
}[] = [
  {
    id: "cod",
    title: "Cash on delivery",
    subtitle: "Pay when the rider reaches your door.",
    icon: "cash-outline",
    accentColor: "#FFF1E8",
  },
  {
    id: "bkash",
    title: "bKash",
    subtitle: "Mock flow for now, real gateway later.",
    icon: "phone-portrait-outline",
    accentColor: "#FFE4EF",
  },
];

const tipOptions = [0, 20, 40, 60] as const;

export function CheckoutScreen() {
  const insets = useSafeAreaInsets();
  const restaurantId = useCartStore((state) => state.restaurantId);
  const items = useCartStore((state) => state.items);
  const pricing = useCartStore((state) => state.pricing);
  const appliedOfferId = useCartStore((state) => state.appliedOfferId);
  const cartNote = useCartStore((state) => state.cartNote);
  const clearCart = useCartStore((state) => state.clearCart);

  const activeAddressId = useLocationStore((state) => state.activeAddressId);
  const activeAddress = useLocationStore((state) => state.activeAddress);

  const placeOrder = useOrderStore((state) => state.placeOrder);
  const networkStatus = useNetworkStore((state) => state.status);
  const preferredPaymentMethod = useProfileStore(
    (state) => state.preferredPaymentMethod,
  );

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    preferredPaymentMethod,
  );
  const [contactlessDelivery, setContactlessDelivery] = useState(false);
  const [riderTip, setRiderTip] = useState<(typeof tipOptions)[number]>(0);
  const [isSubmitting, setSubmitting] = useState(false);
  const [isLocationSheetOpen, setLocationSheetOpen] = useState(false);

  const restaurant = restaurantId ? restaurantByIdMap[restaurantId] : undefined;
  const offer = appliedOfferId ? restaurantOfferMap[appliedOfferId] : undefined;
  const finalPayable = pricing.total + riderTip;
  if (!restaurant || !items.length) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <View style={styles.emptyState}>
          <FeedbackStateCard
            icon="card-outline"
            title="Nothing to check out yet"
            subtitle="Add a few items to your cart first, then we will keep address and payment ready here."
            primaryActionLabel="Back to cart"
            onPrimaryAction={() => {
              router.replace("/(tabs)/cart");
            }}
            tone="warm"
          />
        </View>
      </SafeAreaView>
    );
  }

  const currentRestaurant = restaurant;

  async function handlePlaceOrder() {
    if (isSubmitting || networkStatus === "offline") {
      return;
    }

    setSubmitting(true);

    if (paymentMethod === "bkash") {
      setSubmitting(false);
      router.push("/bkash-payment");
      return;
    }

    const nextOrder = buildOrderFromCart({
      restaurant: currentRestaurant,
      items,
      pricing: {
        ...pricing,
        total: finalPayable,
      },
      paymentMethod,
      address: activeAddress,
      note: cartNote,
      deliveryPreferences: {
        contactless: contactlessDelivery,
        riderTip,
      },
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
          {
            paddingBottom: 160 + Math.max(insets.bottom, 0),
          },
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
            <Text style={styles.title}>Checkout</Text>
            <Text style={styles.subtitle}>
              Choose address and payment to place your order.
            </Text>
          </View>
        </View>

        {networkStatus !== "online" ? (
          <View
            style={[
              styles.networkCard,
              networkStatus === "offline"
                ? styles.networkCardOffline
                : styles.networkCardUnstable,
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
            <View style={styles.networkCopy}>
              <Text style={styles.networkTitle}>
                {networkStatus === "offline"
                  ? "You're offline"
                  : "Network is unstable"}
              </Text>
              <Text style={styles.networkSubtitle}>
                {networkStatus === "offline"
                  ? "Reconnect before placing the order."
                  : "Placing the order may take a little longer."}
              </Text>
            </View>
          </View>
        ) : null}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Deliver to</Text>
          </View>

          <Pressable
            style={styles.addressCard}
            onPress={() => {
              setLocationSheetOpen(true);
            }}
          >
            <View style={styles.addressIconWrap}>
              <Ionicons
                name={
                  activeAddressId === CURRENT_LOCATION_ID
                    ? "locate-outline"
                    : "home-outline"
                }
                size={18}
                color={colors.ink}
              />
            </View>
            <View style={styles.addressCopy}>
              <View style={styles.addressTitleRow}>
                <Text style={styles.addressTitle}>
                  {activeAddressId === CURRENT_LOCATION_ID
                    ? "Current location"
                    : activeAddress.label}
                </Text>
                <View style={styles.changePill}>
                  <Text style={styles.changePillText}>Change</Text>
                </View>
              </View>
              <Text style={styles.addressLine}>{activeAddress.addressLine}</Text>
              <Text style={styles.addressMeta}>{getAddressMetaLine(activeAddress)}</Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Payment</Text>
            <Text style={styles.sectionHint}>Choose one</Text>
          </View>

          <View style={styles.paymentList}>
            {paymentOptions.map((option) => {
              const isActive = paymentMethod === option.id;

              return (
                <Pressable
                  key={option.id}
                  style={[styles.paymentCard, isActive && styles.paymentCardActive]}
                  onPress={() => {
                    setPaymentMethod(option.id);
                  }}
                >
                  <View style={[styles.paymentIconWrap, { backgroundColor: option.accentColor }]}>
                    <Ionicons name={option.icon} size={18} color={colors.ink} />
                  </View>
                  <View style={styles.paymentCopy}>
                    <Text style={styles.paymentTitle}>{option.title}</Text>
                    <Text style={styles.paymentSubtitle}>{option.subtitle}</Text>
                  </View>
                  <Ionicons
                    name={isActive ? "radio-button-on" : "radio-button-off-outline"}
                    size={18}
                    color={isActive ? colors.rose : colors.muted}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Delivery extras</Text>
            <Text style={styles.sectionHint}>Optional</Text>
          </View>

          <View style={styles.extrasCard}>
            <Pressable
              style={[
                styles.extraToggleRow,
                contactlessDelivery && styles.extraToggleRowActive,
              ]}
              onPress={() => {
                setContactlessDelivery((current) => !current);
              }}
            >
              <View style={styles.extraIconWrap}>
                <Ionicons
                  name="hand-left-outline"
                  size={18}
                  color={colors.ink}
                />
              </View>
              <View style={styles.extraCopy}>
                <Text style={styles.extraTitle}>Contactless delivery</Text>
                <Text style={styles.extraSubtitle}>
                  Ask the rider to leave the order at your door or gate.
                </Text>
              </View>
              <View
                style={[
                  styles.togglePill,
                  contactlessDelivery && styles.togglePillActive,
                ]}
              >
                <View
                  style={[
                    styles.toggleThumb,
                    contactlessDelivery && styles.toggleThumbActive,
                  ]}
                />
              </View>
            </Pressable>

            <View style={styles.tipBlock}>
              <View style={styles.tipHeader}>
                <Text style={styles.extraTitle}>Tip your rider</Text>
                <Text style={styles.tipHint}>Optional thanks</Text>
              </View>
              <View style={styles.tipRow}>
                {tipOptions.map((tip) => {
                  const isActive = riderTip === tip;
                  return (
                    <Pressable
                      key={tip}
                      style={[styles.tipChip, isActive && styles.tipChipActive]}
                      onPress={() => {
                        setRiderTip(tip);
                      }}
                    >
                      <Text
                        style={[
                          styles.tipChipText,
                          isActive && styles.tipChipTextActive,
                        ]}
                      >
                        {tip === 0 ? "No tip" : formatCurrency(tip)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.summaryCard}>
            <View style={styles.summaryHeader}>
              <View>
                <Text style={styles.summaryTitle}>{currentRestaurant.name}</Text>
                <Text style={styles.summaryMeta}>
                  {`${formatEta(currentRestaurant.estimatedDeliveryTimeMinutes)} • ${formatDeliveryFee(currentRestaurant.deliveryFee)}`}
                </Text>
              </View>
              <Pressable
                style={styles.changeButton}
                onPress={() => {
                  router.push("/(tabs)/cart");
                }}
              >
                <Text style={styles.changeButtonText}>Edit cart</Text>
              </Pressable>
            </View>

            <View style={styles.summaryItemList}>
              {items.map((item) => {
                const menuItem = menuItemMap[item.menuItemId];
                return (
                  <View key={item.id} style={styles.summaryItemRow}>
                    <Text style={styles.summaryItemName} numberOfLines={1}>
                      {item.quantity}x {menuItem?.name ?? "Menu item"}
                    </Text>
                    <Text style={styles.summaryItemPrice}>
                      {formatCurrency(
                        item.quantity *
                          ((menuItem?.discountedPrice ?? menuItem?.basePrice ?? 0) +
                            item.selectedAddOns.reduce(
                              (total, selected) =>
                                total +
                                (addOnGroupMap[selected.groupId]?.options.find(
                                  (option) => option.id === selected.optionId,
                                )?.price ?? 0),
                              0,
                            ) +
                            item.selectedVariants.reduce(
                              (total, selected) =>
                                total +
                                (variantGroupMap[selected.groupId]?.options.find(
                                  (option) => option.id === selected.optionId,
                                )?.priceDelta ?? 0),
                              0,
                            )),
                      )}
                    </Text>
                  </View>
                );
              })}
            </View>

            {offer ? (
              <View style={styles.appliedOfferCard}>
                <Ionicons name="pricetag" size={16} color={colors.coral} />
                <View style={styles.appliedOfferCopy}>
                  <Text style={styles.appliedOfferTitle}>{offer.title}</Text>
                  <Text style={styles.appliedOfferSubtitle}>Applied from cart</Text>
                </View>
              </View>
            ) : null}

            {cartNote ? (
              <View style={styles.notePreview}>
                <Text style={styles.notePreviewLabel}>Special instructions</Text>
                <Text style={styles.notePreviewText}>{cartNote}</Text>
              </View>
            ) : null}

            <View style={styles.summaryTotals}>
              <SummaryRow label="Subtotal" value={formatCurrency(pricing.subtotal)} />
              <SummaryRow label="Delivery fee" value={formatCurrency(pricing.deliveryFee)} />
              <SummaryRow
                label="Rider tip"
                value={riderTip ? formatCurrency(riderTip) : formatCurrency(0)}
              />
              <SummaryRow
                label="Discount"
                value={`- ${formatCurrency(pricing.discount)}`}
                highlight={pricing.discount > 0}
              />
              <View style={styles.divider} />
              <SummaryRow label="Total" value={formatCurrency(finalPayable)} strong />
            </View>
          </View>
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
            <Text style={styles.footerLabel}>
              {paymentMethod === "bkash" ? "bKash total" : "Payable now"}
            </Text>
            <Text style={styles.footerAmount}>{formatCurrency(finalPayable)}</Text>
          </View>
          <Pressable
            style={[styles.placeOrderButton, isSubmitting && styles.placeOrderButtonDisabled]}
            disabled={isSubmitting || networkStatus === "offline"}
            onPress={() => {
              void handlePlaceOrder();
            }}
          >
            <Text style={styles.placeOrderButtonText}>
              {paymentMethod === "bkash" ? "Continue to bKash" : "Place order"}
            </Text>
          </Pressable>
        </View>
      </View>

      <LocationSheet
        visible={isLocationSheetOpen}
        onClose={() => {
          setLocationSheetOpen(false);
        }}
      />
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
          styles.summaryRowLabel,
          highlight && styles.summaryRowHighlight,
          strong && styles.summaryRowStrong,
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          styles.summaryRowValue,
          highlight && styles.summaryRowHighlight,
          strong && styles.summaryRowStrong,
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.shell },
  content: { paddingBottom: spacing.xxxl, gap: spacing.lg },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, flexDirection: "row", gap: spacing.md },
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
  title: { ...typography.display, color: colors.ink },
  subtitle: { ...typography.body, color: colors.muted },
  networkCard: {
    marginHorizontal: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  networkCardOffline: {
    backgroundColor: "#FFF2ED",
    borderColor: "#FFD7C7",
  },
  networkCardUnstable: {
    backgroundColor: "#FFF6E3",
    borderColor: "#F6DFC0",
  },
  networkCopy: {
    flex: 1,
    gap: 2,
  },
  networkTitle: {
    ...typography.label,
    color: colors.ink,
  },
  networkSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  section: { gap: spacing.sm },
  sectionHeader: { paddingHorizontal: spacing.lg, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { ...typography.title, color: colors.ink },
  sectionHint: { ...typography.small, color: colors.muted },
  addressCard: {
    marginHorizontal: spacing.lg,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  addressIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  addressCopy: { flex: 1, gap: 2 },
  addressTitleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  addressTitle: { ...typography.label, color: colors.ink },
  changePill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: "#FFF1E8",
  },
  changePillText: {
    ...typography.caption,
    color: colors.coral,
  },
  addressLine: { ...typography.body, color: colors.ink },
  addressMeta: { ...typography.small, color: colors.muted },
  paymentList: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  paymentCard: {
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: "#FFF1E8",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    ...shadows.soft,
  },
  paymentCardActive: { backgroundColor: colors.surface },
  paymentIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  paymentCopy: { flex: 1, gap: 2 },
  paymentTitle: { ...typography.label, color: colors.ink },
  paymentSubtitle: { ...typography.small, color: colors.muted },
  extrasCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    gap: spacing.md,
    ...shadows.soft,
  },
  extraToggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  extraToggleRowActive: {
    borderBottomColor: "#D7EFE2",
  },
  extraIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF1E8",
  },
  extraCopy: {
    flex: 1,
    gap: 2,
  },
  extraTitle: {
    ...typography.label,
    color: colors.ink,
  },
  extraSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  togglePill: {
    width: 50,
    height: 30,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 4,
    justifyContent: "center",
  },
  togglePillActive: {
    backgroundColor: "#D8F3E3",
  },
  toggleThumb: {
    width: 22,
    height: 22,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  toggleThumbActive: {
    alignSelf: "flex-end",
    backgroundColor: colors.success,
  },
  tipBlock: {
    gap: spacing.sm,
  },
  tipHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  tipHint: {
    ...typography.caption,
    color: colors.muted,
  },
  tipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  tipChip: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tipChipActive: {
    backgroundColor: "#FFE8F0",
    borderColor: "#F6BFD0",
  },
  tipChipText: {
    ...typography.label,
    color: colors.ink,
  },
  tipChipTextActive: {
    color: colors.rose,
  },
  summaryCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    gap: spacing.md,
    ...shadows.card,
  },
  summaryHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md },
  summaryTitle: { ...typography.title, color: colors.ink },
  summaryMeta: { ...typography.small, color: colors.muted },
  changeButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
  },
  changeButtonText: { ...typography.small, color: colors.ink },
  summaryItemList: { gap: spacing.sm },
  summaryItemRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md },
  summaryItemName: { ...typography.body, color: colors.ink, flex: 1 },
  summaryItemPrice: { ...typography.small, color: colors.ink },
  appliedOfferCard: {
    padding: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: "#FFF1E8",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  appliedOfferCopy: { flex: 1, gap: 2 },
  appliedOfferTitle: { ...typography.label, color: colors.ink },
  appliedOfferSubtitle: { ...typography.small, color: colors.muted },
  notePreview: { padding: spacing.sm, borderRadius: radius.lg, backgroundColor: colors.surfaceMuted, gap: 4 },
  notePreviewLabel: { ...typography.caption, color: colors.coral },
  notePreviewText: { ...typography.small, color: colors.ink },
  summaryTotals: { gap: spacing.sm },
  summaryRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  summaryRowLabel: { ...typography.body, color: colors.muted },
  summaryRowValue: { ...typography.body, color: colors.ink },
  summaryRowHighlight: { color: colors.success },
  summaryRowStrong: { ...typography.label, color: colors.ink },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 2 },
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
  placeOrderButton: {
    minWidth: 150,
    height: 46,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  placeOrderButtonDisabled: { opacity: 0.7 },
  placeOrderButtonText: { ...typography.label, color: colors.rose },
  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.xl },
});

