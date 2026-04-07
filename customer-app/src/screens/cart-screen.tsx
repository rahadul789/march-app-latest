import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { ItemCustomizationSheet } from "@/src/components/restaurant/item-customization-sheet";
import {
  addOnGroupMap,
  menuItemMap,
  menuItemsByRestaurant,
  restaurantByIdMap,
  restaurantOfferMap,
  variantGroupMap,
} from "@/src/data/customer-home";
import {
  formatCurrency,
  formatDeliveryFee,
  formatEta,
} from "@/src/lib/format";
import {
  getRestaurantOffers,
  getOfferProgress,
  getOfferRewardText,
  getOfferUnlockedText,
  isOfferEligibleForSubtotal,
} from "@/src/lib/cart-offers";
import { useCartStore } from "@/src/store/cart-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";
import type { MenuItem } from "@/src/types/models";

export function CartScreen() {
  const { reorderAdded, reorderSkipped } = useLocalSearchParams<{
    reorderAdded?: string;
    reorderSkipped?: string;
  }>();
  const insets = useSafeAreaInsets();
  const restaurantId = useCartStore((state) => state.restaurantId);
  const items = useCartStore((state) => state.items);
  const pricing = useCartStore((state) => state.pricing);
  const appliedOfferId = useCartStore((state) => state.appliedOfferId);
  const cartNote = useCartStore((state) => state.cartNote);
  const addItem = useCartStore((state) => state.addItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const replaceItem = useCartStore((state) => state.replaceItem);
  const setCartNote = useCartStore((state) => state.setCartNote);
  const applyVoucher = useCartStore((state) => state.applyVoucher);
  const clearCart = useCartStore((state) => state.clearCart);
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [voucherQuery, setVoucherQuery] = useState("");
  const [voucherFeedback, setVoucherFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [reorderBannerVisible, setReorderBannerVisible] = useState(
    Boolean(reorderAdded),
  );
  const thresholdProgress = useRef(new Animated.Value(0)).current;

  const restaurant = restaurantId ? restaurantByIdMap[restaurantId] : undefined;
  const appliedOffer = appliedOfferId ? restaurantOfferMap[appliedOfferId] : undefined;
  const restaurantOffers = useMemo(
    () => getRestaurantOffers(restaurantId),
    [restaurantId],
  );
  const manualVoucherOffers = restaurantOffers.filter(
    (item) => item.applicationMode === "code",
  );
  const autoThresholdOffer =
    restaurantOffers.find(
      (item) => item.applicationMode === "auto" && item.thresholdAmount,
    ) ?? undefined;
  const thresholdProgressState = getOfferProgress(
    autoThresholdOffer,
    pricing.subtotal,
  );
  const isThresholdApplied =
    Boolean(autoThresholdOffer) && appliedOfferId === autoThresholdOffer?.id;
  const appliedVoucherMessage = appliedOffer
    ? pricing.discount > 0
      ? voucherFeedback?.type === "success"
        ? voucherFeedback.message
        : `${getOfferUnlockedText(appliedOffer)}.`
      : `${appliedOffer.title} saved. Discount will show once the order qualifies.`
    : null;
  const editingCartItem = editingItemId
    ? items.find((item) => item.id === editingItemId) ?? null
    : null;
  const sheetMenuItem =
    customizingItem ??
    (editingCartItem ? menuItemMap[editingCartItem.menuItemId] ?? null : null);

  const quantityByMenuItem = useMemo(
    () =>
      items.reduce<Record<string, { cartItemId: string; quantity: number }>>(
        (acc, item) => {
          const current = acc[item.menuItemId];
          acc[item.menuItemId] = current
            ? { cartItemId: current.cartItemId, quantity: current.quantity + item.quantity }
            : { cartItemId: item.id, quantity: item.quantity };
          return acc;
        },
        {},
      ),
    [items],
  );

  const suggestedItems = useMemo(() => {
    if (!restaurantId) {
      return [];
    }

    return (menuItemsByRestaurant[restaurantId] ?? [])
      .filter((item) => item.isPopular && item.isAvailable)
      .slice(0, 4);
  }, [restaurantId]);

  useEffect(() => {
    Animated.spring(thresholdProgress, {
      toValue: thresholdProgressState.progress,
      damping: 18,
      stiffness: 140,
      mass: 0.6,
      useNativeDriver: false,
    }).start();
  }, [thresholdProgress, thresholdProgressState.progress]);

  useEffect(() => {
    if (!reorderAdded) {
      return;
    }

    const timeoutId = setTimeout(() => {
      setReorderBannerVisible(false);
    }, 3600);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [reorderAdded]);

  function handleIncrease(item: MenuItem) {
    if (item.addOnGroupIds.length || item.variantGroupIds.length) {
      setCustomizingItem(item);
      setEditingItemId(null);
      return;
    }

    addItem({ menuItemId: item.id, quantity: 1 });
  }

  function handleDecrease(item: MenuItem) {
    const current = quantityByMenuItem[item.id];
    if (!current) {
      return;
    }

    updateQuantity(current.cartItemId, current.quantity - 1);
  }

  function handleApplyVoucher() {
    const normalized = voucherQuery.trim().toLowerCase();

    if (!normalized) {
      setVoucherFeedback({
        type: "error",
        message: "Enter a voucher code first.",
      });
      return;
    }

    const matchedVoucher = manualVoucherOffers.find((item) => {
      const titleMatch = item.title.toLowerCase() === normalized;
      const codeMatch = item.code?.toLowerCase() === normalized;

      return titleMatch || codeMatch;
    });

    if (!matchedVoucher) {
      setVoucherFeedback({
        type: "error",
        message: "This voucher is not valid for the current cart.",
      });
      return;
    }

    if (!isOfferEligibleForSubtotal(matchedVoucher, pricing.subtotal)) {
      setVoucherFeedback({
        type: "error",
        message: `Add ${formatCurrency(
          matchedVoucher.minOrderAmount - pricing.subtotal,
        )} more to use ${matchedVoucher.code ?? matchedVoucher.title}.`,
      });
      return;
    }

    applyVoucher(matchedVoucher.id);
    setVoucherFeedback({
      type: "success",
      message: `${matchedVoucher.title} applied successfully.`,
    });
  }
  function handleRemoveVoucher() {
    applyVoucher(null);
    setVoucherFeedback(null);
    setVoucherQuery("");
  }

  if (!restaurant || !items.length) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <View style={styles.emptyState}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="bag-handle-outline" size={34} color={colors.rose} />
          </View>
          <Text style={styles.emptyTitle}>Your cart is still chill</Text>
          <Text style={styles.emptySubtitle}>
            Add a few cravings from a restaurant, and we will keep checkout ready here.
          </Text>
          <Pressable
            style={styles.emptyButton}
            onPress={() => {
              router.push("/(tabs)/browse");
            }}
          >
            <Text style={styles.emptyButtonText}>Browse restaurants</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const reorderAddedCount = Number(reorderAdded ?? 0);
  const reorderSkippedCount = Number(reorderSkipped ?? 0);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingBottom: 140 + Math.max(insets.bottom, 0),
          },
        ]}
      >
        {reorderBannerVisible && reorderAddedCount > 0 ? (
          <View style={styles.reorderBanner}>
            <View style={styles.reorderBannerIconWrap}>
              <Ionicons
                name="checkmark-circle"
                size={18}
                color={colors.success}
              />
            </View>
            <View style={styles.reorderBannerCopy}>
              <Text style={styles.reorderBannerTitle}>
                Reorder added to your cart
              </Text>
              <Text style={styles.reorderBannerSubtitle}>
                {reorderSkippedCount > 0
                  ? `${reorderAddedCount} items were added. ${reorderSkippedCount} unavailable item${reorderSkippedCount > 1 ? "s were" : " was"} skipped.`
                  : `${reorderAddedCount} items were added from your past order.`}
              </Text>
            </View>
            <Pressable
              hitSlop={10}
              onPress={() => {
                setReorderBannerVisible(false);
              }}
            >
              <Ionicons name="close" size={18} color={colors.muted} />
            </Pressable>
          </View>
        ) : null}

        <View style={styles.header}>
          <Text style={styles.kicker}>Cart</Text>
          <Text style={styles.title}>Your cart</Text>
          <Text style={styles.subtitle}>
            Review your items, voucher, and total before checkout.
          </Text>
          <View style={styles.headerStatRow}>
            <InfoPill
              icon="bag-handle-outline"
              label="Items"
              value={`${items.reduce((total, item) => total + item.quantity, 0)}`}
              tint="#FFE9F1"
            />
            <InfoPill
              icon="pricetag-outline"
              label="Discount"
              value={
                pricing.discount > 0
                  ? `-${formatCurrency(pricing.discount)}`
                  : "No deal yet"
              }
              tint="#FFF1E8"
            />
            <InfoPill
              icon="create-outline"
              label="Note"
              value={cartNote.trim() ? "Added" : "Optional"}
              tint="#EAF2FF"
            />
          </View>
        </View>

        <View style={styles.restaurantCard}>
          <View style={styles.restaurantCardHeader}>
            <View style={styles.restaurantCardCopy}>
              <Text style={styles.restaurantName}>{restaurant.name}</Text>
              <Text style={styles.restaurantMeta}>
                {formatEta(restaurant.estimatedDeliveryTimeMinutes)} •{" "}
                {formatDeliveryFee(restaurant.deliveryFee)}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                clearCart();
              }}
              style={styles.clearButton}
            >
              <Text style={styles.clearButtonText}>Clear</Text>
            </Pressable>
          </View>

          <View style={styles.itemList}>
            {items.map((item) => {
              const menuItem = menuItemMap[item.menuItemId];

              if (!menuItem) {
                return null;
              }

              const selectedAddOnGroups = Object.entries(
                item.selectedAddOns.reduce<Record<string, string[]>>(
                  (accumulator, selectedOption) => {
                    const group = addOnGroupMap[selectedOption.groupId];
                    const optionName = group?.options.find(
                      (option) => option.id === selectedOption.optionId,
                    )?.name;

                    if (!group || !optionName) {
                      return accumulator;
                    }

                    const current = accumulator[group.name] ?? [];

                    return {
                      ...accumulator,
                      [group.name]: [...current, optionName],
                    };
                  },
                  {},
                ),
              ).map(([groupName, optionNames]) => ({
                groupName,
                label: optionNames.join(", "),
              }));
              const selectedVariantGroups = Object.entries(
                item.selectedVariants.reduce<Record<string, string[]>>(
                  (accumulator, selectedOption) => {
                    const group = variantGroupMap[selectedOption.groupId];
                    const optionName = group?.options.find(
                      (option) => option.id === selectedOption.optionId,
                    )?.name;

                    if (!group || !optionName) {
                      return accumulator;
                    }

                    const current = accumulator[group.name] ?? [];

                    return {
                      ...accumulator,
                      [group.name]: [...current, optionName],
                    };
                  },
                  {},
                ),
              ).map(([groupName, optionNames]) => ({
                groupName,
                label: optionNames.join(", "),
              }));
              const selectedAddOnsPrice = item.selectedAddOns.reduce(
                (total, selectedOption) =>
                  total +
                  (addOnGroupMap[selectedOption.groupId]?.options.find(
                    (option) => option.id === selectedOption.optionId,
                    )?.price ?? 0),
                0,
              );
              const selectedVariantsPrice = item.selectedVariants.reduce(
                (total, selectedOption) =>
                  total +
                  (variantGroupMap[selectedOption.groupId]?.options.find(
                    (option) => option.id === selectedOption.optionId,
                  )?.priceDelta ?? 0),
                0,
              );
              const effectiveUnitPrice =
                (menuItem.discountedPrice ?? menuItem.basePrice) +
                selectedAddOnsPrice +
                selectedVariantsPrice;
              const isCustomizable =
                menuItem.addOnGroupIds.length > 0 || menuItem.variantGroupIds.length > 0;

              return (
                <Pressable
                  key={item.id}
                  style={styles.itemRow}
                  disabled={!isCustomizable}
                  onPress={() => {
                    setEditingItemId(item.id);
                    setCustomizingItem(null);
                  }}
                >
                  <Image
                    source={menuItem.image}
                    style={styles.itemImage}
                    contentFit="cover"
                    transition={120}
                    cachePolicy="memory-disk"
                  />

                  <View style={styles.itemCopy}>
                    <View style={styles.itemTitleRow}>
                      <Text style={styles.itemTitle} numberOfLines={2}>
                        {menuItem.name}
                      </Text>
                      {isCustomizable ? (
                        <View style={styles.editPill}>
                          <Text style={styles.editPillText}>Edit</Text>
                        </View>
                      ) : null}
                    </View>

                    <View style={styles.itemPriceRow}>
                      <Text style={styles.itemPrice}>
                        {formatCurrency(effectiveUnitPrice)} each
                      </Text>
                      <Text style={styles.itemLineTotal}>
                        {formatCurrency(effectiveUnitPrice * item.quantity)}
                      </Text>
                    </View>

                    {selectedVariantGroups.length || selectedAddOnGroups.length ? (
                      <View style={styles.selectionGroupList}>
                        {selectedVariantGroups.map((group) => (
                          <View
                            key={`${item.id}-${group.groupName}`}
                            style={styles.selectionCard}
                          >
                            <Text style={styles.selectionLabel}>{group.groupName}</Text>
                            <Text style={styles.selectionValue}>{group.label}</Text>
                          </View>
                        ))}
                        {selectedAddOnGroups.map((group) => (
                          <View
                            key={`${item.id}-${group.groupName}`}
                            style={styles.selectionCard}
                          >
                            <Text style={styles.selectionLabel}>{group.groupName}</Text>
                            <Text style={styles.selectionValue}>{group.label}</Text>
                          </View>
                        ))}
                      </View>
                    ) : null}

                    <View style={styles.itemFooterRow}>
                      <View style={styles.quantityControl}>
                        <Pressable
                          style={styles.quantityButton}
                          onPress={() => {
                            updateQuantity(item.id, item.quantity - 1);
                          }}
                        >
                          <Ionicons
                            name={item.quantity === 1 ? "trash-outline" : "remove"}
                            size={16}
                            color={colors.ink}
                          />
                        </Pressable>
                        <Text style={styles.quantityText}>{item.quantity}</Text>
                        <Pressable
                          style={styles.quantityButton}
                          onPress={() => {
                            updateQuantity(item.id, item.quantity + 1);
                          }}
                        >
                          <Ionicons name="add" size={16} color={colors.ink} />
                        </Pressable>
                      </View>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            style={styles.addMoreLink}
            onPress={() => {
              router.push(`/restaurant/${restaurant.slug}`);
            }}
          >
            <Ionicons name="add-circle-outline" size={18} color={colors.coral} />
            <Text style={styles.addMoreLinkText}>Add more items</Text>
          </Pressable>
        </View>

        {autoThresholdOffer ? (
          <View
            style={[
              styles.offerJourneyCard,
              isThresholdApplied && styles.offerJourneyCardActive,
            ]}
          >
            <View style={styles.offerJourneyGlow} />
            <View style={styles.offerJourneyHeader}>
              <View style={styles.offerJourneyBadge}>
                <Ionicons
                  name={
                    isThresholdApplied
                      ? "sparkles"
                      : "pricetag-outline"
                  }
                  size={14}
                  color={isThresholdApplied ? colors.surface : colors.coral}
                />
                <Text
                  style={[
                    styles.offerJourneyBadgeText,
                    isThresholdApplied && styles.offerJourneyBadgeTextActive,
                  ]}
                >
                  {isThresholdApplied ? "Applied" : "Voucher progress"}
                </Text>
              </View>
              <Text style={styles.offerJourneyMeta}>
                {formatCurrency(pricing.subtotal)} / {formatCurrency(autoThresholdOffer.thresholdAmount ?? 0)}
              </Text>
            </View>

            <Text style={styles.offerJourneyTitle}>
              {isThresholdApplied
                ? getOfferUnlockedText(autoThresholdOffer)
                : thresholdProgressState.isUnlocked
                  ? `${getOfferRewardText(autoThresholdOffer)} is ready`
                : `Unlock ${getOfferRewardText(autoThresholdOffer)}`}
            </Text>
            <Text style={styles.offerJourneySubtitle}>
              {isThresholdApplied
                ? "The reward is already included in your total."
                : thresholdProgressState.isUnlocked
                  ? "You have crossed the minimum. Remove any current voucher to use this saving."
                : `Add ${formatCurrency(thresholdProgressState.remaining)} more and we will apply it automatically.`}
            </Text>

            <View style={styles.offerJourneyTrack}>
              <Animated.View
                style={[
                  styles.offerJourneyFill,
                  isThresholdApplied && styles.offerJourneyFillActive,
                  {
                    width: thresholdProgress.interpolate({
                      inputRange: [0, 1],
                      outputRange: ["0%", "100%"],
                    }),
                  },
                ]}
              />
            </View>

            <View style={styles.offerJourneyFooter}>
              <Text style={styles.offerJourneyFootnote}>
                {isThresholdApplied
                  ? `Savings live: -${formatCurrency(pricing.discount)}`
                  : thresholdProgressState.isUnlocked
                    ? `Eligible now: ${getOfferRewardText(autoThresholdOffer)}`
                  : "One voucher at a time. No code needed here."}
              </Text>
              {isThresholdApplied ? (
                <View style={styles.offerJourneySuccessPill}>
                  <Ionicons
                    name="checkmark-circle"
                    size={15}
                    color={colors.success}
                  />
                  <Text style={styles.offerJourneySuccessText}>Applied</Text>
                </View>
              ) : null}
            </View>
          </View>
        ) : null}

        {suggestedItems.length ? (
          <View style={styles.suggestionSection}>
            <View style={styles.suggestionHeader}>
              <View style={styles.suggestionTitleRow}>
                <Ionicons name="sparkles" size={16} color={colors.coral} />
                <Text style={styles.suggestionTitle}>Popular with your order</Text>
              </View>
              <Text style={styles.suggestionSubtitle}>
                Quick add-ons other customers also picked.
              </Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.suggestionRow}
            >
              {suggestedItems.map((item) => {
                const current = quantityByMenuItem[item.id];

                return (
                  <SuggestedItemCard
                    key={item.id}
                    item={item}
                    quantity={current?.quantity ?? 0}
                    onPressIncrease={handleIncrease}
                    onPressDecrease={handleDecrease}
                  />
                );
              })}
            </ScrollView>
          </View>
        ) : null}

        <View style={styles.voucherSection}>
          <View style={styles.voucherField}>
            <View style={styles.voucherFieldIcon}>
              <Ionicons name="ticket-outline" size={18} color={colors.coral} />
            </View>
            <TextInput
              value={voucherQuery}
              onChangeText={(value) => {
                setVoucherQuery(value);
                if (voucherFeedback?.type === "error") {
                  setVoucherFeedback(null);
                }
              }}
              placeholder={
                manualVoucherOffers.length
                  ? "Enter voucher code"
                  : "No voucher code for this restaurant"
              }
              placeholderTextColor={colors.muted}
              style={styles.voucherInput}
              autoCapitalize="characters"
              autoCorrect={false}
              spellCheck={false}
              editable
            />
            <Pressable
              style={styles.voucherApplyButton}
              onPress={() => {
                handleApplyVoucher();
              }}
            >
              <Text style={styles.voucherApplyButtonText}>Apply</Text>
            </Pressable>
          </View>

          {appliedOffer && appliedVoucherMessage ? (
            <View style={styles.voucherSuccessRow}>
              <View style={styles.voucherSuccessPill}>
                <Ionicons
                  name="checkmark-circle"
                  size={16}
                  color={colors.success}
                />
                <Text style={styles.voucherSuccessText}>{appliedVoucherMessage}</Text>
              </View>
              <Pressable
                style={styles.voucherRemoveButton}
                onPress={handleRemoveVoucher}
              >
                <Text style={styles.voucherRemoveButtonText}>Remove</Text>
              </Pressable>
            </View>
          ) : null}

          {voucherFeedback?.type === "error" ? (
            <Text style={styles.voucherErrorText}>{voucherFeedback.message}</Text>
          ) : null}
        </View>

        <View style={styles.noteCard}>
          <View style={styles.noteHeader}>
            <View style={styles.noteTitleBlock}>
              <Text style={styles.noteTitle}>Special instructions</Text>
              <Text style={styles.noteSubtitle}>
                Common note for the whole order, not for individual items.
              </Text>
            </View>
            <View style={styles.optionalPillSubtle}>
              <Text style={styles.optionalPillSubtleText}>Optional</Text>
            </View>
          </View>
          <TextInput
            value={cartNote}
            onChangeText={setCartNote}
            placeholder="Less spicy, knock before calling, sauce on the side..."
            placeholderTextColor={colors.muted}
            style={styles.noteInput}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            maxLength={140}
          />
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Price summary</Text>

          <SummaryRow label="Subtotal" value={formatCurrency(pricing.subtotal)} />
          <SummaryRow label="Delivery fee" value={formatCurrency(pricing.deliveryFee)} />
          <SummaryRow
            label="Discount"
            value={`- ${formatCurrency(pricing.discount)}`}
            highlight={pricing.discount > 0}
          />
          <View style={styles.divider} />
          <SummaryRow
            label="Total"
            value={formatCurrency(pricing.total)}
            strong
          />
        </View>
      </ScrollView>

      <View
        style={[
          styles.checkoutWrap,
          {
            paddingBottom: Math.max(insets.bottom, 12),
          },
        ]}
      >
        <View style={styles.checkoutCard}>
          <View style={styles.checkoutCopy}>
            <Text style={styles.checkoutLabel}>Payable now</Text>
            <Text style={styles.checkoutAmount}>{formatCurrency(pricing.total)}</Text>
          </View>
          <Pressable
            style={styles.checkoutButton}
            onPress={() => {
              router.push("/checkout");
            }}
            >
            <Text style={styles.checkoutButtonText}>Checkout</Text>
          </Pressable>
        </View>
      </View>

      <ItemCustomizationSheet
        visible={Boolean(sheetMenuItem)}
        item={sheetMenuItem}
        initialQuantity={editingCartItem?.quantity ?? 1}
        initialSelectedAddOns={editingCartItem?.selectedAddOns ?? []}
        initialSelectedVariants={editingCartItem?.selectedVariants ?? []}
        onClose={() => {
          setEditingItemId(null);
          setCustomizingItem(null);
        }}
        onSubmit={({ item, quantity, selectedAddOns, selectedVariants }) => {
          if (editingCartItem) {
            replaceItem(editingCartItem.id, {
              menuItemId: item.id,
              quantity,
              selectedAddOns,
              selectedVariants,
            });
          } else {
            addItem({
              menuItemId: item.id,
              quantity,
              selectedAddOns,
              selectedVariants,
            });
          }
          setEditingItemId(null);
          setCustomizingItem(null);
        }}
      />
    </SafeAreaView>
  );
}

type SummaryRowProps = {
  label: string;
  value: string;
  highlight?: boolean;
  strong?: boolean;
};

function SummaryRow({
  label,
  value,
  highlight = false,
  strong = false,
}: SummaryRowProps) {
  return (
    <View style={styles.summaryRow}>
      <Text
        style={[
          styles.summaryLabel,
          highlight && styles.summaryLabelHighlight,
          strong && styles.summaryLabelStrong,
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          styles.summaryValue,
          highlight && styles.summaryValueHighlight,
          strong && styles.summaryValueStrong,
        ]}
      >
        {value}
      </Text>
    </View>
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

function SuggestedItemCard({
  item,
  quantity,
  onPressIncrease,
  onPressDecrease,
}: {
  item: MenuItem;
  quantity: number;
  onPressIncrease: (item: MenuItem) => void;
  onPressDecrease: (item: MenuItem) => void;
}) {
  const isCustomizable =
    item.addOnGroupIds.length > 0 || item.variantGroupIds.length > 0;

  return (
    <View style={styles.suggestedCard}>
      <View style={styles.suggestedBadge}>
        <Ionicons name="flame" size={12} color={colors.coral} />
        <Text style={styles.suggestedBadgeText}>Popular</Text>
      </View>
      <Text numberOfLines={1} style={styles.suggestedName}>
        {item.name}
      </Text>
      <Text style={styles.suggestedPrice}>
        {isCustomizable
          ? `Starts from ${formatCurrency(item.discountedPrice ?? item.basePrice)}`
          : formatCurrency(item.discountedPrice ?? item.basePrice)}
      </Text>

      {quantity > 0 ? (
        <View style={styles.suggestedQuantityControl}>
          <Pressable
            style={styles.suggestedIconButton}
            onPress={() => {
              onPressDecrease(item);
            }}
          >
            <Ionicons
              name={quantity === 1 ? "trash-outline" : "remove"}
              size={14}
              color={colors.ink}
            />
          </Pressable>
          <Text style={styles.suggestedQuantityText}>{quantity}</Text>
          <Pressable
            style={[styles.suggestedIconButton, styles.suggestedIconButtonPrimary]}
            onPress={() => {
              onPressIncrease(item);
            }}
          >
            <Ionicons name="add" size={14} color={colors.surface} />
          </Pressable>
        </View>
      ) : (
        <Pressable
          style={styles.suggestedAddButton}
          onPress={() => {
            onPressIncrease(item);
          }}
        >
          <Ionicons name="add" size={14} color={colors.surface} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.shell,
  },
  reorderBanner: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: "#EFFAF5",
    borderWidth: 1,
    borderColor: "#CDEDDC",
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    ...shadows.soft,
  },
  reorderBannerIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  reorderBannerCopy: {
    flex: 1,
    gap: 2,
  },
  reorderBannerTitle: {
    ...typography.label,
    color: colors.ink,
  },
  reorderBannerSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  content: {
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  kicker: {
    ...typography.caption,
    color: colors.rose,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  title: {
    ...typography.display,
    color: colors.ink,
  },
  subtitle: {
    ...typography.body,
    color: colors.muted,
    maxWidth: "92%",
  },
  headerStatRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  infoPill: {
    flex: 1,
    minHeight: 72,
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
  infoPillLabel: {
    ...typography.small,
    color: colors.muted,
  },
  infoPillValue: {
    ...typography.label,
    color: colors.ink,
  },
  restaurantCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    gap: spacing.md,
    ...shadows.card,
  },
  restaurantCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  restaurantCardCopy: {
    flex: 1,
    gap: 2,
  },
  restaurantName: {
    ...typography.title,
    color: colors.ink,
  },
  restaurantMeta: {
    ...typography.small,
    color: colors.muted,
  },
  clearButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
  },
  clearButtonText: {
    ...typography.small,
    color: colors.ink,
  },
  addMoreLink: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  addMoreLinkText: {
    ...typography.label,
    color: colors.coral,
  },
  offerJourneyCard: {
    position: "relative",
    overflow: "hidden",
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.xxl,
    backgroundColor: "#FFF0E5",
    borderWidth: 1,
    borderColor: "rgba(255,122,89,0.12)",
    gap: spacing.sm,
    ...shadows.soft,
  },
  offerJourneyCardActive: {
    backgroundColor: "#F1FBF5",
    borderColor: "rgba(41,163,102,0.26)",
  },
  offerJourneyGlow: {
    position: "absolute",
    top: -34,
    right: -18,
    width: 108,
    height: 108,
    borderRadius: radius.full,
    backgroundColor: "rgba(255,122,89,0.16)",
  },
  offerJourneyHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  offerJourneyBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
  },
  offerJourneyBadgeText: {
    ...typography.caption,
    color: colors.coral,
  },
  offerJourneyBadgeTextActive: {
    color: colors.success,
  },
  offerJourneyMeta: {
    ...typography.caption,
    color: colors.muted,
  },
  offerJourneyTitle: {
    ...typography.title,
    color: colors.ink,
  },
  offerJourneySubtitle: {
    ...typography.body,
    color: colors.muted,
  },
  offerJourneyTrack: {
    height: 12,
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,0.72)",
    overflow: "hidden",
  },
  offerJourneyFill: {
    height: "100%",
    borderRadius: radius.full,
    backgroundColor: colors.coral,
  },
  offerJourneyFillActive: {
    backgroundColor: colors.success,
  },
  offerJourneyFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  offerJourneyFootnote: {
    ...typography.small,
    color: colors.muted,
    flex: 1,
  },
  offerJourneySuccessPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: "#EFFAF5",
  },
  offerJourneySuccessText: {
    ...typography.caption,
    color: colors.success,
  },
  itemList: {
    gap: spacing.sm,
  },
  itemRow: {
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceMuted,
  },
  itemImage: {
    width: 74,
    height: 74,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  itemCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  itemTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  itemTitle: {
    ...typography.label,
    color: colors.ink,
    flex: 1,
  },
  itemPriceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  editPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: "#FFF1E8",
  },
  editPillText: {
    ...typography.caption,
    color: colors.coral,
  },
  suggestionSection: {
    gap: spacing.sm,
  },
  suggestionHeader: {
    paddingHorizontal: spacing.lg,
    gap: 2,
  },
  suggestionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  suggestionTitle: {
    ...typography.title,
    color: colors.ink,
  },
  suggestionSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  suggestionRow: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
    paddingRight: spacing.xl,
  },
  suggestedCard: {
    width: 162,
    padding: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    gap: spacing.xs,
    ...shadows.soft,
  },
  suggestedBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: "#FFF1E8",
  },
  suggestedBadgeText: {
    ...typography.caption,
    color: colors.coral,
  },
  suggestedName: {
    ...typography.label,
    color: colors.ink,
  },
  suggestedPrice: {
    ...typography.small,
    color: colors.muted,
  },
  suggestedAddButton: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.rose,
  },
  suggestedQuantityControl: {
    minWidth: 96,
    height: 36,
    paddingHorizontal: 4,
    borderRadius: radius.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFF1E8",
  },
  suggestedIconButton: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  suggestedIconButtonPrimary: {
    backgroundColor: colors.rose,
  },
  suggestedQuantityText: {
    ...typography.label,
    color: colors.ink,
    minWidth: 20,
    textAlign: "center",
  },
  itemPrice: {
    ...typography.small,
    color: colors.muted,
  },
  itemLineTotal: {
    ...typography.label,
    color: colors.ink,
  },
  itemMeta: {
    ...typography.small,
    color: colors.muted,
  },
  selectionGroupList: {
    gap: spacing.xs,
    marginTop: 2,
  },
  selectionCard: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    gap: 2,
  },
  selectionLabel: {
    ...typography.caption,
    color: colors.coral,
  },
  selectionValue: {
    ...typography.small,
    color: colors.ink,
  },
  itemFooterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    paddingTop: 2,
  },
  quantityControl: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    alignSelf: "flex-start",
    backgroundColor: "#FFF1E8",
    borderRadius: radius.full,
    paddingHorizontal: 4,
    height: 36,
  },
  quantityButton: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  quantityText: {
    ...typography.label,
    color: colors.ink,
    minWidth: 18,
    textAlign: "center",
  },
  voucherSection: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  voucherField: {
    minHeight: 56,
    paddingLeft: spacing.sm,
    paddingRight: spacing.xs,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    ...shadows.soft,
  },
  voucherFieldIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF1E8",
  },
  voucherInput: {
    flex: 1,
    ...typography.body,
    color: colors.ink,
  },
  voucherApplyButton: {
    minWidth: 78,
    height: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ink,
  },
  voucherApplyButtonMuted: {
    backgroundColor: colors.muted,
  },
  voucherApplyButtonText: {
    ...typography.label,
    color: colors.surface,
  },
  voucherSuccessRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    flexWrap: "wrap",
  },
  voucherSuccessPill: {
    minHeight: 38,
    alignSelf: "flex-start",
    paddingHorizontal: spacing.sm,
    paddingRight: spacing.md,
    borderRadius: radius.full,
    backgroundColor: "#EEF8F2",
    borderWidth: 1,
    borderColor: "rgba(41,163,102,0.2)",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  voucherSuccessText: {
    ...typography.small,
    color: colors.success,
  },
  voucherRemoveButton: {
    minHeight: 38,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: "rgba(41,163,102,0.24)",
  },
  voucherRemoveButtonText: {
    ...typography.small,
    color: colors.success,
  },
  voucherErrorText: {
    ...typography.small,
    color: colors.coral,
    paddingHorizontal: spacing.xs,
  },
  noteCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    gap: spacing.sm,
    ...shadows.soft,
  },
  noteHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  noteTitleBlock: {
    flex: 1,
    gap: 2,
  },
  noteTitle: {
    ...typography.title,
    color: colors.ink,
  },
  optionalPillSubtle: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: "#FFF5EE",
  },
  optionalPillSubtleText: {
    ...typography.caption,
    color: colors.coral,
  },
  optionalPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
  },
  optionalPillText: {
    ...typography.caption,
    color: colors.muted,
  },
  noteSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  noteInput: {
    minHeight: 82,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
    ...typography.body,
    color: colors.ink,
  },
  summaryCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    gap: spacing.sm,
    ...shadows.soft,
  },
  summaryTitle: {
    ...typography.title,
    color: colors.ink,
    marginBottom: 2,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryLabel: {
    ...typography.body,
    color: colors.muted,
  },
  summaryValue: {
    ...typography.body,
    color: colors.ink,
  },
  summaryLabelHighlight: {
    color: colors.success,
  },
  summaryValueHighlight: {
    color: colors.success,
  },
  summaryLabelStrong: {
    ...typography.label,
    color: colors.ink,
  },
  summaryValueStrong: {
    ...typography.label,
    color: colors.ink,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 2,
  },
  checkoutWrap: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    bottom: 0,
  },
  checkoutCard: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.xxl,
    backgroundColor: colors.rose,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    ...shadows.card,
  },
  checkoutCopy: {
    flex: 1,
    gap: 0,
  },
  checkoutLabel: {
    ...typography.small,
    color: "rgba(255,255,255,0.82)",
  },
  checkoutAmount: {
    ...typography.title,
    color: colors.surface,
  },
  checkoutButton: {
    minWidth: 164,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  checkoutButtonText: {
    ...typography.label,
    color: colors.rose,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  emptyIconWrap: {
    width: 88,
    height: 88,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFE8F0",
    ...shadows.card,
  },
  emptyTitle: {
    ...typography.title,
    color: colors.ink,
    textAlign: "center",
  },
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
  emptyButtonText: {
    ...typography.label,
    color: colors.surface,
  },
});
