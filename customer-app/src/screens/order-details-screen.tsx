import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { FeedbackStateCard } from "@/src/components/ui/feedback-state-card";
import {
  addOnGroupMap,
  restaurantByIdMap,
  variantGroupMap,
} from "@/src/data/customer-home";
import {
  formatCurrency,
  formatDateTimeAmPm,
} from "@/src/lib/format";
import {
  canUserCancelOrder,
  getOrderCancellationSupportCopy,
  isOrderActive,
  isOrderCancelled,
  orderStatusMeta,
  orderStatusSteps,
} from "@/src/lib/orders";
import { getRestaurantReviewSummary } from "@/src/lib/reviews";
import { useCartStore } from "@/src/store/cart-store";
import { useOrderStore } from "@/src/store/order-store";
import { useReviewStore } from "@/src/store/review-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";

export function OrderDetailsScreen() {
  const { id, justPlaced } = useLocalSearchParams<{
    id: string;
    justPlaced?: string;
  }>();
  const insets = useSafeAreaInsets();
  const reorderFromOrder = useCartStore((state) => state.reorderFromOrder);
  const orders = useOrderStore((state) => state.orders);
  const submitOrderReview = useOrderStore((state) => state.submitOrderReview);
  const cancelOrderByUser = useOrderStore((state) => state.cancelOrderByUser);
  const submittedReviews = useReviewStore((state) => state.reviews);
  const submitReview = useReviewStore((state) => state.submitReview);

  const order = orders.find((item) => item.id === id);
  const restaurant = order ? restaurantByIdMap[order.restaurantId] : undefined;

  const [score, setScore] = useState(order?.review?.score ?? 0);
  const [reviewText, setReviewText] = useState(order?.review?.reviewText ?? "");
  const [isPlacedBannerVisible, setPlacedBannerVisible] = useState(
    justPlaced === "1",
  );
  const [reorderNotice, setReorderNotice] = useState<{
    type: "success" | "error";
    title: string;
    subtitle: string;
  } | null>(null);
  const [isCancelModalVisible, setCancelModalVisible] = useState(false);
  const sparkleProgress = useRef(new Animated.Value(0)).current;
  const iconGlow = useRef(new Animated.Value(0)).current;
  const shouldAnimateTrackLive = order?.status === "picked_up";
  const trimmedReviewText = reviewText.trim();

  useEffect(() => {
    if (justPlaced !== "1") {
      return;
    }

    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const timeoutId = setTimeout(() => {
      setPlacedBannerVisible(false);
    }, 4200);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [justPlaced]);

  useEffect(() => {
    if (!reorderNotice) {
      return;
    }

    const timeoutId = setTimeout(() => {
      setReorderNotice(null);
    }, 3200);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [reorderNotice]);

  useEffect(() => {
    if (!shouldAnimateTrackLive) {
      sparkleProgress.stopAnimation();
      iconGlow.stopAnimation();
      sparkleProgress.setValue(0);
      iconGlow.setValue(0);
      return;
    }

    const sparkleLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(sparkleProgress, {
          toValue: 1,
          duration: 1700,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(sparkleProgress, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );

    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(iconGlow, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(iconGlow, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );

    sparkleLoop.start();
    glowLoop.start();

    return () => {
      sparkleLoop.stop();
      glowLoop.stop();
    };
  }, [iconGlow, shouldAnimateTrackLive, sparkleProgress]);

  const sparkleTranslateX = sparkleProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [-10, 8],
  });
  const sparkleTranslateY = sparkleProgress.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [3, -7, 1],
  });
  const sparkleOpacity = sparkleProgress.interpolate({
    inputRange: [0, 0.2, 0.7, 1],
    outputRange: [0, 1, 0.9, 0],
  });
  const glowScale = iconGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1.16],
  });
  const glowOpacity = iconGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [0.16, 0.34],
  });

  const reviewSummary = useMemo(() => {
    if (!restaurant) {
      return null;
    }

    return getRestaurantReviewSummary(restaurant, submittedReviews);
  }, [restaurant, submittedReviews]);

  if (!order || !restaurant) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <View style={styles.emptyState}>
          <FeedbackStateCard
            icon="receipt-outline"
            title="Order not found"
            subtitle="This order is no longer available. Go back to your orders list and open another one."
            primaryActionLabel="Back to orders"
            onPrimaryAction={() => {
              router.replace("/(tabs)/orders");
            }}
            tone="neutral"
          />
        </View>
      </SafeAreaView>
    );
  }

  const currentOrder = order;
  const currentRestaurant = restaurant;
  const currentStatusIndex = Math.max(
    orderStatusSteps.indexOf(currentOrder.status),
    0,
  );
  const isActiveOrder = isOrderActive(currentOrder.status);
  const isCancelledOrder = isOrderCancelled(currentOrder.status);
  const canCancelOrder = canUserCancelOrder(currentOrder.status);
  const canReview = currentOrder.status === "delivered" && !currentOrder.review;
  const shouldShowLiveMap = currentOrder.status === "picked_up";
  const shouldShowTrackLiveButton = isActiveOrder;
  const shouldShowReportIssueButton = currentOrder.status !== "placed";
  const trackingBanner = (() => {
    switch (currentOrder.status) {
      case "placed":
        return {
          title: "Order placed successfully",
          subtitle: "The restaurant received your order. Rider assignment starts after food is ready.",
          icon: "receipt-outline" as const,
          tint: "#FFE8F0",
          accent: colors.rose,
        };
      case "confirmed":
        return {
          title: "Restaurant confirmed your order",
          subtitle: "The kitchen is getting things ready. We will assign a rider after the food is ready.",
          icon: "checkmark-done-circle-outline" as const,
          tint: "#EAF2FF",
          accent: colors.sky,
        };
      case "preparing":
        return {
          title: "Your food is being prepared",
          subtitle: "Rider assignment starts after the food is ready for pickup.",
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
            currentOrder.cancellationReason ??
              "This order was cancelled before the restaurant accepted it.",
            getOrderCancellationSupportCopy(
              currentOrder.status,
              currentOrder.paymentMethod,
            ),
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
            currentOrder.cancellationReason ??
              "The restaurant could not accept this order.",
            getOrderCancellationSupportCopy(
              currentOrder.status,
              currentOrder.paymentMethod,
            ),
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

  async function handleSubmitReview() {
    if (!canReview || !score) {
      return;
    }

    const createdAt = new Date().toISOString();
    const nextText = reviewText.trim();

    submitOrderReview(currentOrder.id, {
      score,
      reviewText: nextText,
      createdAt,
    });
    submitReview({
      order: currentOrder,
      score,
      reviewText: nextText,
      createdAt,
    });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  function handleReorder() {
    const result = reorderFromOrder(currentOrder);

    if (!result.addedCount) {
      setReorderNotice({
        type: "error",
        title: "Items unavailable right now",
        subtitle: "This past order cannot be reordered because the items are currently unavailable.",
      });
      return;
    }

    router.push({
      pathname: "/(tabs)/cart",
      params: {
        reorderAdded: `${result.addedCount}`,
        reorderSkipped: `${result.skippedCount}`,
      },
    });
  }

  function handleOpenTracking() {
    router.push({
      pathname: "/orders/[id]/tracking",
      params: { id: currentOrder.id },
    });
  }

  async function handleCancelOrder() {
    cancelOrderByUser(
      currentOrder.id,
      "You cancelled this order before the restaurant accepted it.",
    );
    setCancelModalVisible(false);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  function handleBackPress() {
    router.replace("/(tabs)/orders");
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingBottom: spacing.xxxl + Math.max(insets.bottom, 20),
          },
        ]}
      >
        <View style={styles.topHeader}>
          <Pressable
            style={styles.backButton}
            onPress={handleBackPress}
          >
            <Ionicons name="chevron-back" size={20} color={colors.ink} />
          </Pressable>

          <View style={styles.headerCopy}>
            <Text style={styles.kicker}>Order details</Text>
            <Text style={styles.title}>{currentRestaurant.name}</Text>
            <Text style={styles.subtitle}>
              Order #{currentOrder.id.replace("order-", "").slice(0, 8).toUpperCase()}
            </Text>
          </View>
        </View>

        {isPlacedBannerVisible ? (
          <View style={styles.placedBanner}>
            <View style={styles.placedBannerIconWrap}>
              <Ionicons
                name="checkmark-circle"
                size={20}
                color={colors.success}
              />
            </View>
            <View style={styles.placedBannerCopy}>
              <Text style={styles.placedBannerTitle}>Order placed successfully</Text>
              <Text style={styles.placedBannerSubtitle}>
                The restaurant received your order. You can track updates from here.
              </Text>
            </View>
            <Pressable
              hitSlop={10}
              onPress={() => {
                setPlacedBannerVisible(false);
              }}
            >
              <Ionicons name="close" size={18} color={colors.muted} />
            </Pressable>
          </View>
        ) : null}

        {reorderNotice ? (
          <View
            style={[
              styles.placedBanner,
              reorderNotice.type === "error" && styles.reorderNoticeError,
            ]}
          >
            <View style={styles.placedBannerIconWrap}>
              <Ionicons
                name={
                  reorderNotice.type === "success"
                    ? "checkmark-circle"
                    : "alert-circle"
                }
                size={20}
                color={
                  reorderNotice.type === "success" ? colors.success : colors.coral
                }
              />
            </View>
            <View style={styles.placedBannerCopy}>
              <Text style={styles.placedBannerTitle}>{reorderNotice.title}</Text>
              <Text style={styles.placedBannerSubtitle}>
                {reorderNotice.subtitle}
              </Text>
            </View>
            <Pressable
              hitSlop={10}
              onPress={() => {
                setReorderNotice(null);
              }}
            >
              <Ionicons name="close" size={18} color={colors.muted} />
            </Pressable>
          </View>
        ) : null}

        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <Image
              source={currentRestaurant.logo}
              style={styles.heroLogo}
              contentFit="cover"
              transition={120}
              cachePolicy="memory-disk"
            />
            <View style={styles.heroCopy}>
              <View
                style={[
                  styles.statusPill,
                  { backgroundColor: `${orderStatusMeta[order.status].color}18` },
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
              <Text style={styles.heroMeta}>
                Placed {formatDateTimeAmPm(order.placedAt)}
              </Text>
            </View>
          </View>

          <View style={styles.heroSummaryRow}>
            <View style={styles.heroMetric}>
              <Text style={styles.heroMetricValue}>
                {formatCurrency(order.pricing.total)}
              </Text>
              <Text style={styles.heroMetricLabel}>Total paid</Text>
            </View>
            <View style={styles.heroMetric}>
              <Text style={styles.heroMetricValue}>{order.items.length}</Text>
              <Text style={styles.heroMetricLabel}>Items</Text>
            </View>
            <View style={styles.heroMetric}>
              <Text style={styles.heroMetricValue}>
                {order.paymentMethod === "bkash" ? "bKash" : "COD"}
              </Text>
              <Text style={styles.heroMetricLabel}>Payment</Text>
            </View>
          </View>
        </View>

        <View style={styles.liveCard}>
          {isCancelledOrder && trackingBanner ? (
            <View
              style={[
                styles.cancelledStateCard,
                { backgroundColor: trackingBanner.tint },
              ]}
            >
              <View
                style={[
                  styles.cancelledStateIconWrap,
                  { backgroundColor: `${trackingBanner.accent}18` },
                ]}
              >
                <Ionicons
                  name={trackingBanner.icon}
                  size={20}
                  color={trackingBanner.accent}
                />
              </View>
              <View style={styles.cancelledStateCopy}>
                <Text style={styles.cancelledStateTitle}>{trackingBanner.title}</Text>
                <Text style={styles.cancelledStateSubtitle}>
                  {trackingBanner.subtitle}
                </Text>
                {currentOrder.status === "cancelled_by_restaurant" ? (
                  <View style={styles.cancelledStateActions}>
                    <Pressable
                      style={styles.cancelledStateActionButton}
                      onPress={() => {
                        router.push({
                          pathname: "/orders/[id]/report-issue",
                          params: { id: currentOrder.id },
                        });
                      }}
                    >
                      <Ionicons
                        name="alert-circle-outline"
                        size={15}
                        color={colors.ink}
                      />
                      <Text style={styles.cancelledStateActionText}>
                        Report issue
                      </Text>
                    </Pressable>
                    <Pressable
                      style={styles.cancelledStateActionButton}
                      onPress={() => {
                        router.push("/payment-refunds");
                      }}
                    >
                      <Ionicons
                        name="wallet-outline"
                        size={15}
                        color={colors.ink}
                      />
                      <Text style={styles.cancelledStateActionText}>
                        Refund help
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            </View>
          ) : null}

          {shouldShowTrackLiveButton ? (
            <>
              <Pressable
                style={styles.trackLiveButton}
                onPress={handleOpenTracking}
              >
                <View style={styles.trackLiveIconWrap}>
                  {shouldShowLiveMap ? (
                    <Animated.View
                      pointerEvents="none"
                      style={[
                        styles.trackLiveIconGlow,
                        {
                          opacity: glowOpacity,
                          transform: [{ scale: glowScale }],
                        },
                      ]}
                    />
                  ) : null}
                  <Ionicons
                    name="map-outline"
                    size={18}
                    color={colors.surface}
                  />
                </View>
                <View style={styles.trackLiveButtonCopy}>
                  <Text style={styles.trackLiveButtonTitle}>Track live</Text>
                  <Text style={styles.trackLiveButtonSubtitle}>
                    {shouldShowLiveMap
                      ? "Open full map, rider movement, and arrival updates."
                      : trackingBanner?.subtitle ?? "See the latest tracking state for this order."}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.surface} />
                {shouldShowLiveMap ? (
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.sparkleBadge,
                      {
                        opacity: sparkleOpacity,
                        transform: [
                          { translateX: sparkleTranslateX },
                          { translateY: sparkleTranslateY },
                        ],
                      },
                    ]}
                  >
                    <Ionicons name="sparkles" size={12} color={colors.ink} />
                  </Animated.View>
                ) : null}
              </Pressable>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.miniTimelineScroll}
              >
                {orderStatusSteps.map((status, index) => {
                  const meta = orderStatusMeta[status];
                  const isCompleted = index <= currentStatusIndex;
                  const isCurrent = status === currentOrder.status;

                  return (
                    <View key={`mini-${status}`} style={styles.miniTimelineItem}>
                      <View
                        style={[
                          styles.miniTimelineDot,
                          isCompleted && {
                            backgroundColor: meta.color,
                            borderColor: meta.color,
                          },
                        ]}
                      >
                        <Ionicons
                          name={meta.icon}
                          size={12}
                          color={isCompleted ? colors.surface : colors.muted}
                        />
                      </View>
                      <Text
                        style={[
                          styles.miniTimelineLabel,
                          isCurrent && styles.miniTimelineLabelActive,
                        ]}
                      >
                        {meta.shortLabel}
                      </Text>
                      {index < orderStatusSteps.length - 1 ? (
                        <View
                          style={[
                            styles.miniTimelineConnector,
                            isCompleted && styles.miniTimelineConnectorDone,
                          ]}
                        />
                      ) : null}
                    </View>
                  );
                })}
              </ScrollView>
            </>
          ) : null}

          <View style={styles.actionButtonColumn}>
            {canCancelOrder ? (
              <Pressable
                style={[styles.secondaryActionButton, styles.secondaryActionButtonDanger]}
                onPress={() => {
                  setCancelModalVisible(true);
                }}
              >
                <Ionicons name="close-circle-outline" size={16} color={colors.coral} />
                <Text
                  style={[
                    styles.secondaryActionButtonText,
                    styles.secondaryActionButtonTextDanger,
                  ]}
                >
                  Cancel order
                </Text>
              </Pressable>
            ) : null}

            {shouldShowReportIssueButton ? (
              <Pressable
                style={styles.secondaryActionButton}
                onPress={() => {
                  router.push({
                    pathname: "/orders/[id]/report-issue",
                    params: { id: currentOrder.id },
                  });
                }}
              >
                <Ionicons name="alert-circle-outline" size={16} color={colors.ink} />
                <Text style={styles.secondaryActionButtonText}>Report issue</Text>
              </Pressable>
            ) : null}

            <Pressable
              style={styles.receiptButton}
              onPress={() => {
                router.push({
                  pathname: "/orders/[id]/receipt",
                  params: { id: currentOrder.id },
                });
              }}
            >
              <Ionicons name="document-text-outline" size={17} color={colors.ink} />
              <Text style={styles.receiptButtonText}>View receipt</Text>
            </Pressable>
          </View>
        </View>

        {currentOrder.reportedIssue ? (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Reported issue</Text>
              <Text style={styles.sectionHint}>Sent</Text>
            </View>

            <View style={styles.reportedIssueCard}>
              <View style={styles.reportedIssueTopRow}>
                <View style={styles.reportedIssueBadge}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={14}
                    color={colors.coral}
                  />
                  <Text style={styles.reportedIssueBadgeText}>
                    {formatIssueCategoryLabel(currentOrder.reportedIssue.category)}
                  </Text>
                </View>
                <Text style={styles.reportedIssueTime}>
                  {formatDateTimeAmPm(currentOrder.reportedIssue.createdAt)}
                </Text>
              </View>
              {currentOrder.reportedIssue.details ? (
                <Text style={styles.reportedIssueText}>
                  {currentOrder.reportedIssue.details}
                </Text>
              ) : (
                <Text style={styles.reportedIssueText}>
                  Your report has been saved with this order.
                </Text>
              )}
            </View>
          </View>
        ) : null}

        {!isActiveOrder && !isCancelledOrder ? (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Tracking timeline</Text>
              <Text style={styles.sectionHint}>
                {orderStatusMeta[order.status].shortLabel}
              </Text>
            </View>

            <View style={styles.timelineList}>
              {orderStatusSteps.map((status, index) => {
                const meta = orderStatusMeta[status];
                const isCompleted = index <= currentStatusIndex;
                const isCurrent = status === order.status;

                return (
                  <View key={status} style={styles.timelineRow}>
                    <View style={styles.timelineRail}>
                      <View
                        style={[
                          styles.timelineDot,
                          isCompleted && {
                            backgroundColor: meta.color,
                            borderColor: meta.color,
                          },
                        ]}
                      >
                        <Ionicons
                          name={meta.icon}
                          size={13}
                          color={isCompleted ? colors.surface : colors.muted}
                        />
                      </View>
                      {index < orderStatusSteps.length - 1 ? (
                        <View
                          style={[
                            styles.timelineLine,
                            isCompleted && styles.timelineLineDone,
                          ]}
                        />
                      ) : null}
                    </View>

                    <View style={styles.timelineCopy}>
                      <View style={styles.timelineTitleRow}>
                        <Text style={styles.timelineTitle}>{meta.label}</Text>
                        {isCurrent ? (
                          <View style={styles.currentBadge}>
                            <Text style={styles.currentBadgeText}>Latest</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={styles.timelineDescription}>
                        {meta.description}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}

        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Delivery details</Text>
          </View>

          <View style={styles.detailLine}>
            <Ionicons name="location-outline" size={16} color={colors.coral} />
            <View style={styles.detailCopy}>
              <Text style={styles.detailLabel}>{order.address.label}</Text>
              <Text style={styles.detailValue}>{order.address.addressLine}</Text>
              <Text style={styles.detailMeta}>{order.address.area}</Text>
            </View>
          </View>

          <View style={styles.detailLine}>
            <Ionicons name="wallet-outline" size={16} color={colors.coral} />
            <View style={styles.detailCopy}>
              <Text style={styles.detailLabel}>Payment method</Text>
              <Text style={styles.detailValue}>
                {order.paymentMethod === "bkash"
                  ? "bKash"
                  : "Cash on delivery"}
              </Text>
            </View>
          </View>

          {order.deliveryPreferences ? (
            <View style={styles.detailLine}>
              <Ionicons name="bicycle-outline" size={16} color={colors.coral} />
              <View style={styles.detailCopy}>
                <Text style={styles.detailLabel}>Delivery extras</Text>
                <Text style={styles.detailValue}>
                  {order.deliveryPreferences.contactless
                    ? "Contactless delivery"
                    : "Hand-to-hand delivery"}
                </Text>
                {order.deliveryPreferences.riderTip > 0 ? (
                  <Text style={styles.detailMeta}>
                    Rider tip {formatCurrency(order.deliveryPreferences.riderTip)}
                  </Text>
                ) : null}
              </View>
            </View>
          ) : null}

          {order.note ? (
            <View style={styles.noteCard}>
              <Text style={styles.noteLabel}>Special instructions</Text>
              <Text style={styles.noteText}>{order.note}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Items in this order</Text>
          </View>

          <View style={styles.itemList}>
            {order.items.map((item) => {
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

                    return {
                      ...accumulator,
                      [group.name]: [...(accumulator[group.name] ?? []), optionName],
                    };
                  },
                  {},
                ),
              );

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

                    return {
                      ...accumulator,
                      [group.name]: [...(accumulator[group.name] ?? []), optionName],
                    };
                  },
                  {},
                ),
              );

              return (
                <View key={item.id} style={styles.itemRow}>
                  <Image
                    source={item.image}
                    style={styles.itemImage}
                    contentFit="cover"
                    transition={120}
                    cachePolicy="memory-disk"
                  />
                  <View style={styles.itemCopy}>
                    <View style={styles.itemTopRow}>
                      <Text style={styles.itemTitle}>
                        {item.quantity}x {item.name}
                      </Text>
                      <Text style={styles.itemPrice}>
                        {formatCurrency(item.unitPrice * item.quantity)}
                      </Text>
                    </View>

                    {selectedVariantGroups.length || selectedAddOnGroups.length ? (
                      <View style={styles.optionGroupList}>
                        {selectedVariantGroups.map(([groupName, optionNames]) => (
                          <View key={`${item.id}-${groupName}`} style={styles.optionPill}>
                            <Text style={styles.optionPillLabel}>{groupName}</Text>
                            <Text style={styles.optionPillValue}>
                              {optionNames.join(", ")}
                            </Text>
                          </View>
                        ))}
                        {selectedAddOnGroups.map(([groupName, optionNames]) => (
                          <View key={`${item.id}-${groupName}`} style={styles.optionPill}>
                            <Text style={styles.optionPillLabel}>{groupName}</Text>
                            <Text style={styles.optionPillValue}>
                              {optionNames.join(", ")}
                            </Text>
                          </View>
                        ))}
                      </View>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>

          <View style={styles.summaryBlock}>
            <SummaryRow label="Subtotal" value={formatCurrency(order.pricing.subtotal)} />
            <SummaryRow label="Delivery fee" value={formatCurrency(order.pricing.deliveryFee)} />
            <SummaryRow
              label="Rider tip"
              value={formatCurrency(order.deliveryPreferences?.riderTip ?? 0)}
            />
            <SummaryRow
              label="Discount"
              value={`- ${formatCurrency(order.pricing.discount)}`}
              highlight={order.pricing.discount > 0}
            />
            <View style={styles.divider} />
            <SummaryRow label="Total" value={formatCurrency(order.pricing.total)} strong />
          </View>
        </View>

        {order.status === "delivered" ? (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Rate this restaurant</Text>
              {reviewSummary ? (
                <Text style={styles.sectionHint}>
                  {reviewSummary.count
                    ? `${reviewSummary.average.toFixed(1)} overall`
                    : "Be the first"}
                </Text>
              ) : null}
            </View>

            {order.review ? (
              <View style={styles.reviewDoneCard}>
                <View style={styles.reviewDoneBadge}>
                  <Ionicons
                    name="checkmark-circle"
                    size={16}
                    color={colors.success}
                  />
                  <Text style={styles.reviewDoneBadgeText}>Review submitted</Text>
                </View>
                <View style={styles.reviewStarsRow}>
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Ionicons
                      key={`submitted-${index}`}
                      name={index < order.review!.score ? "star" : "star-outline"}
                      size={18}
                      color={colors.amber}
                    />
                  ))}
                </View>
                <Text style={styles.reviewDoneText}>
                  {order.review.reviewText || "You rated this order without a written note."}
                </Text>
              </View>
            ) : (
              <View style={styles.reviewComposer}>
                <Text style={styles.reviewPrompt}>
                  Let others know how this order felt for you.
                </Text>
                <View style={styles.reviewStarsRow}>
                  {Array.from({ length: 5 }).map((_, index) => {
                    const nextScore = index + 1;
                    return (
                      <Pressable
                        key={`draft-${nextScore}`}
                        style={styles.reviewStarButton}
                        onPress={() => {
                          setScore(nextScore);
                        }}
                      >
                        <Ionicons
                          name={score >= nextScore ? "star" : "star-outline"}
                          size={24}
                          color={colors.amber}
                        />
                      </Pressable>
                    );
                  })}
                </View>

                <TextInput
                  value={reviewText}
                  onChangeText={setReviewText}
                  placeholder="What stood out? Taste, packaging, speed..."
                  placeholderTextColor={colors.muted}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                  style={styles.reviewInput}
                  maxLength={220}
                />
                <Text style={styles.reviewHelperText}>
                  Optional note {trimmedReviewText.length ? `- ${trimmedReviewText.length}/220` : ""}
                </Text>

                <Pressable
                  style={[
                    styles.submitReviewButton,
                    !score && styles.submitReviewButtonDisabled,
                  ]}
                  disabled={!score}
                  onPress={() => {
                    void handleSubmitReview();
                  }}
                >
                  <Text style={styles.submitReviewButtonText}>Submit review</Text>
                </Pressable>
              </View>
            )}
          </View>
        ) : null}

        <Pressable
          style={styles.reorderButton}
          onPress={
            currentOrder.status === "delivered" || isCancelledOrder
              ? handleReorder
              : () => {
                  router.push(`/restaurant/${order.restaurantSlug}`);
                }
          }
        >
          <Ionicons name="add-circle-outline" size={18} color={colors.surface} />
          <Text style={styles.reorderButtonText}>
            {currentOrder.status === "delivered" || isCancelledOrder
              ? "Reorder from this restaurant"
              : "Add more from this restaurant"}
          </Text>
        </Pressable>
      </ScrollView>

      <Modal
        visible={isCancelModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setCancelModalVisible(false);
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconWrap}>
              <Ionicons
                name="close-circle-outline"
                size={22}
                color={colors.coral}
              />
            </View>
            <Text style={styles.modalTitle}>Cancel this order?</Text>
            <Text style={styles.modalSubtitle}>
              You can cancel only before the restaurant accepts the order. This
              action will stop tracking for this order.
            </Text>

            <View style={styles.modalActions}>
              <Pressable
                style={styles.modalSecondaryButton}
                onPress={() => {
                  setCancelModalVisible(false);
                }}
              >
                <Text style={styles.modalSecondaryButtonText}>Keep order</Text>
              </Pressable>
              <Pressable
                style={styles.modalPrimaryButton}
                onPress={() => {
                  void handleCancelOrder();
                }}
              >
                <Text style={styles.modalPrimaryButtonText}>Yes, cancel</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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

function formatIssueCategoryLabel(category: string) {
  switch (category) {
    case "late_delivery":
      return "Late delivery";
    case "wrong_or_missing_item":
      return "Wrong or missing item";
    case "delivery_problem":
      return "Delivery problem";
    case "payment_or_refund":
      return "Payment or refund";
    case "restaurant_cancellation":
      return "Restaurant cancellation";
    case "other":
      return "Other issue";
    default:
      return "Issue reported";
  }
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.shell },
  content: { gap: spacing.lg, paddingBottom: spacing.xxxl },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  topHeader: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  placedBanner: {
    marginHorizontal: spacing.lg,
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
  reorderNoticeError: {
    backgroundColor: "#FFF2ED",
    borderColor: "#FFD7C7",
  },
  placedBannerIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  placedBannerCopy: {
    flex: 1,
    gap: 2,
  },
  placedBannerTitle: {
    ...typography.label,
    color: colors.ink,
  },
  placedBannerSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  liveTopBar: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  headerCopy: { flex: 1, gap: 2 },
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
  subtitle: { ...typography.small, color: colors.muted },
  heroCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    gap: spacing.sm,
    ...shadows.card,
  },
  heroTopRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  heroLogo: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
  },
  heroCopy: { flex: 1, gap: spacing.xs },
  statusPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  statusPillText: { ...typography.caption },
  heroMeta: { ...typography.body, color: colors.muted },
  heroSummaryRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  heroMetric: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
    gap: 2,
  },
  heroMetricValue: { ...typography.label, color: colors.ink },
  heroMetricLabel: { ...typography.caption, color: colors.muted },
  liveCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.xs,
    borderRadius: radius.xxl,
    backgroundColor: "transparent",
    gap: spacing.sm,
  },
  cancelledStateCard: {
    minHeight: 112,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.xxl,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    ...shadows.soft,
  },
  cancelledStateIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelledStateCopy: {
    flex: 1,
    gap: 4,
  },
  cancelledStateTitle: {
    ...typography.label,
    color: colors.ink,
  },
  cancelledStateSubtitle: {
    ...typography.body,
    color: colors.muted,
  },
  cancelledStateActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  cancelledStateActionButton: {
    minHeight: 38,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
  },
  cancelledStateActionText: {
    ...typography.caption,
    color: colors.ink,
  },
  trackLiveButton: {
    position: "relative",
    minHeight: 64,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: colors.ink,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    overflow: "hidden",
    ...shadows.soft,
  },
  trackLiveIconWrap: {
    position: "relative",
    width: 34,
    height: 34,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  trackLiveIconGlow: {
    position: "absolute",
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.amber,
  },
  trackLiveButtonCopy: {
    flex: 1,
    gap: 4,
  },
  trackLiveButtonTitle: {
    ...typography.label,
    color: colors.surface,
  },
  trackLiveButtonSubtitle: {
    ...typography.caption,
    color: "rgba(255,255,255,0.74)",
  },
  sparkleBadge: {
    position: "absolute",
    top: 8,
    right: 14,
    width: 22,
    height: 22,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFE49B",
  },
  actionButtonColumn: {
    gap: spacing.sm,
  },
  secondaryActionButton: {
    minHeight: 46,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    ...shadows.soft,
  },
  secondaryActionButtonDanger: {
    backgroundColor: "#FFF2ED",
    borderWidth: 1,
    borderColor: "#FFD6C9",
  },
  secondaryActionButtonText: {
    ...typography.label,
    color: colors.ink,
  },
  secondaryActionButtonTextDanger: {
    color: colors.coral,
  },
  receiptButton: {
    minHeight: 46,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    ...shadows.soft,
  },
  receiptButtonText: {
    ...typography.label,
    color: colors.ink,
  },
  reportedIssueCard: {
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: "#FFF5EE",
    gap: spacing.sm,
  },
  reportedIssueTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  reportedIssueBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
  },
  reportedIssueBadgeText: {
    ...typography.caption,
    color: colors.coral,
  },
  reportedIssueTime: {
    ...typography.caption,
    color: colors.muted,
  },
  reportedIssueText: {
    ...typography.body,
    color: colors.ink,
  },
  miniTimelineScroll: {
    paddingHorizontal: spacing.xs,
    gap: spacing.xs,
  },
  miniTimelineItem: {
    minWidth: 92,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  miniTimelineDot: {
    width: 26,
    height: 26,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  miniTimelineLabel: {
    ...typography.caption,
    color: colors.muted,
    minWidth: 46,
  },
  miniTimelineLabelActive: {
    color: colors.ink,
  },
  miniTimelineConnector: {
    width: 24,
    height: 2,
    borderRadius: radius.full,
    backgroundColor: colors.border,
  },
  miniTimelineConnectorDone: {
    backgroundColor: colors.mint,
  },
  pickupInfoCard: {
    padding: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: "rgba(255,255,255,0.72)",
    gap: spacing.sm,
  },
  pickupInfoMain: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  pickupInfoIconWrap: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,122,89,0.12)",
  },
  pickupInfoCopy: {
    flex: 1,
    gap: 2,
  },
  pickupInfoLabel: {
    ...typography.caption,
    color: colors.coral,
    textTransform: "uppercase",
    letterSpacing: 0.7,
  },
  pickupInfoTitle: {
    ...typography.small,
    color: colors.ink,
  },
  pickupInfoMeta: {
    ...typography.caption,
    color: colors.muted,
  },
  pickupRiderPill: {
    minHeight: 48,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  pickupPendingPill: {
    minHeight: 48,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: "#FFF8E8",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  pickupRiderCopy: {
    flex: 1,
    gap: 2,
  },
  pickupRiderLabel: {
    ...typography.caption,
    color: colors.muted,
  },
  pickupRiderValue: {
    ...typography.small,
    color: colors.ink,
  },
  liveMapFrame: {
    padding: 2,
    borderRadius: radius.xxl,
    backgroundColor: "rgba(255,255,255,0.56)",
  },
  liveStatusBanner: {
    minHeight: 132,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    borderRadius: radius.xxl,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  liveStatusBannerIcon: {
    width: 54,
    height: 54,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  liveStatusBannerCopy: {
    flex: 1,
    gap: 4,
  },
  liveStatusBannerTitle: {
    ...typography.label,
    color: colors.ink,
    fontSize: 16,
    lineHeight: 21,
  },
  liveStatusBannerSubtitle: {
    ...typography.body,
    color: colors.muted,
  },
  liveBannerActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  liveBannerPrimaryButton: {
    minHeight: 42,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    backgroundColor: colors.ink,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
  },
  liveBannerPrimaryButtonText: {
    ...typography.small,
    color: colors.surface,
  },
  liveBannerSecondaryButton: {
    minHeight: 42,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
  },
  liveBannerSecondaryButtonText: {
    ...typography.small,
    color: colors.ink,
  },
  routePreviewCard: {
    overflow: "hidden",
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    flexDirection: "row",
    gap: spacing.md,
    ...shadows.soft,
  },
  routeGlow: {
    position: "absolute",
    right: -18,
    top: -18,
    width: 88,
    height: 88,
    borderRadius: radius.full,
    backgroundColor: "rgba(255,122,89,0.08)",
  },
  routeLineWrap: {
    width: 18,
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  routeDot: {
    width: 12,
    height: 12,
    borderRadius: radius.full,
  },
  routeLine: {
    flex: 1,
    width: 2,
    marginVertical: 6,
    backgroundColor: colors.border,
  },
  routeCopyColumn: { flex: 1, gap: spacing.md },
  routeStopRow: { gap: 3 },
  routeStopLabel: { ...typography.caption, color: colors.muted },
  routeStopValue: { ...typography.label, color: colors.ink },
  sectionCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    gap: spacing.sm,
    ...shadows.soft,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  sectionTitle: { ...typography.title, color: colors.ink },
  sectionHint: { ...typography.small, color: colors.muted },
  timelineList: { gap: spacing.sm },
  timelineRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  timelineRail: { width: 24, alignItems: "center" },
  timelineDot: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  timelineLine: {
    width: 2,
    minHeight: 30,
    marginTop: 4,
    backgroundColor: colors.border,
  },
  timelineLineDone: { backgroundColor: colors.mint },
  timelineCopy: { flex: 1, paddingBottom: spacing.sm, gap: 4 },
  timelineTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  timelineTitle: { ...typography.label, color: colors.ink },
  currentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: "#FFE8F0",
  },
  currentBadgeText: { ...typography.caption, color: colors.rose },
  timelineDescription: { ...typography.body, color: colors.muted },
  detailLine: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  detailCopy: { flex: 1, gap: 2 },
  detailLabel: { ...typography.caption, color: colors.coral, textTransform: "uppercase", letterSpacing: 0.7 },
  detailValue: { ...typography.label, color: colors.ink },
  detailMeta: { ...typography.small, color: colors.muted },
  riderRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  riderAvatar: {
    width: 52,
    height: 52,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  riderCopy: { flex: 1, gap: 2 },
  riderName: { ...typography.label, color: colors.ink },
  riderMeta: { ...typography.small, color: colors.muted },
  riderHintText: { ...typography.caption, color: colors.coral },
  riderActions: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  riderActionButton: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  noteCard: {
    padding: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
    gap: 4,
  },
  noteLabel: { ...typography.caption, color: colors.coral },
  noteText: { ...typography.body, color: colors.ink },
  itemList: { gap: spacing.md },
  itemRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  itemImage: {
    width: 62,
    height: 62,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
  },
  itemCopy: { flex: 1, gap: spacing.xs },
  itemTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  itemTitle: { ...typography.label, color: colors.ink, flex: 1 },
  itemPrice: { ...typography.small, color: colors.ink },
  optionGroupList: { gap: spacing.xs },
  optionPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
    gap: 2,
  },
  optionPillLabel: { ...typography.caption, color: colors.coral },
  optionPillValue: { ...typography.small, color: colors.ink },
  summaryBlock: {
    marginTop: spacing.sm,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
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
  reviewComposer: { gap: spacing.md },
  reviewPrompt: { ...typography.body, color: colors.muted },
  reviewStarsRow: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  reviewStarButton: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  reviewInput: {
    minHeight: 104,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
    ...typography.body,
    color: colors.ink,
  },
  reviewHelperText: {
    ...typography.caption,
    color: colors.muted,
    marginTop: -6,
  },
  submitReviewButton: {
    minHeight: 52,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.rose,
  },
  submitReviewButtonDisabled: { opacity: 0.55 },
  submitReviewButtonText: { ...typography.label, color: colors.surface },
  reviewDoneCard: {
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: "#EFFAF5",
    gap: spacing.sm,
  },
  reviewDoneBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
  },
  reviewDoneBadgeText: { ...typography.caption, color: colors.success },
  reviewDoneText: { ...typography.body, color: colors.ink },
  reorderButton: {
    marginHorizontal: spacing.lg,
    minHeight: 54,
    borderRadius: radius.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    backgroundColor: colors.ink,
  },
  reorderButtonText: { ...typography.label, color: colors.surface },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(20,18,24,0.38)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  modalCard: {
    width: "100%",
    maxWidth: 420,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    alignItems: "center",
    gap: spacing.sm,
    ...shadows.card,
  },
  modalIconWrap: {
    width: 54,
    height: 54,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF1E8",
  },
  modalTitle: {
    ...typography.title,
    color: colors.ink,
    textAlign: "center",
  },
  modalSubtitle: {
    ...typography.body,
    color: colors.muted,
    textAlign: "center",
  },
  modalActions: {
    width: "100%",
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  modalSecondaryButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  modalSecondaryButtonText: {
    ...typography.label,
    color: colors.ink,
  },
  modalPrimaryButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ink,
  },
  modalPrimaryButtonText: {
    ...typography.label,
    color: colors.surface,
  },
});
