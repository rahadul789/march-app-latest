import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewToken,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { FeedbackStateCard } from "@/src/components/ui/feedback-state-card";
import { ItemCustomizationSheet } from "@/src/components/restaurant/item-customization-sheet";
import { MenuItemCard } from "@/src/components/restaurant/menu-item-card";
import {
  addOnGroupMap,
  menuCategoriesByRestaurant,
  menuItemsByRestaurant,
  restaurantMap,
  restaurantOfferMap,
  variantGroupMap,
} from "@/src/data/customer-home";
import {
  formatCompactCount,
  formatCurrency,
  formatDeliveryFee,
  formatEta,
  formatRating,
  formatTime12Hour,
} from "@/src/lib/format";
import {
  getOfferProgress,
  getOfferRewardText,
  getOfferUnlockedText,
} from "@/src/lib/cart-offers";
import {
  getRestaurantReviews,
  getRestaurantReviewSummary,
} from "@/src/lib/reviews";
import { useCartStore } from "@/src/store/cart-store";
import { useFavoritesStore } from "@/src/store/favorites-store";
import { useRecentlyViewedStore } from "@/src/store/recently-viewed-store";
import { useReviewStore } from "@/src/store/review-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";
import type { CartSelectedOption, MenuItem } from "@/src/types/models";

const AnimatedFlatList = Animated.createAnimatedComponent(FlatList as any);
const weekdayOrder = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

type TabItem = { id: string; label: string };
type Row =
  | { id: "popular"; kind: "popular"; items: MenuItem[] }
  | {
      id: string;
      kind: "section";
      categoryId: string;
      title: string;
      description?: string;
    }
  | { id: string; kind: "item"; categoryId: string; item: MenuItem }
  | { id: "empty"; kind: "empty" };

type PendingCartAdd = {
  item: MenuItem;
  quantity?: number;
  selectedAddOns?: CartSelectedOption[];
  selectedVariants?: CartSelectedOption[];
};

function getSelectedAddOnPrice(selectedAddOns: CartSelectedOption[]) {
  return selectedAddOns.reduce((total, selectedOption) => {
    const group = addOnGroupMap[selectedOption.groupId];
    const option = group?.options.find((item) => item.id === selectedOption.optionId);

    return total + (option?.price ?? 0);
  }, 0);
}

function getSelectedVariantPrice(selectedVariants: CartSelectedOption[]) {
  return selectedVariants.reduce((total, selectedOption) => {
    const group = variantGroupMap[selectedOption.groupId];
    const option = group?.options.find((item) => item.id === selectedOption.optionId);

    return total + (option?.priceDelta ?? 0);
  }, 0);
}

export function RestaurantDetailsScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const insets = useSafeAreaInsets();
  const scrollY = useRef(new Animated.Value(0)).current;
  const listRef = useRef<FlatList<Row>>(null);
  const controlsYRef = useRef(0);
  const controlsHeightRef = useRef(106);
  const activeCategoryRef = useRef("");
  const ignoreAutoSyncUntilRef = useRef(0);
  const overlayVisibleRef = useRef(false);
  const categoryScrollRefs = useRef<
    Record<"inline" | "overlay", ScrollView | null>
  >({
    inline: null,
    overlay: null,
  });
  const categoryLayoutsRef = useRef<
    Record<"inline" | "overlay", Record<string, { x: number; width: number }>>
  >({ inline: {}, overlay: {} });
  const categoryViewportRef = useRef<Record<"inline" | "overlay", number>>({
    inline: 0,
    overlay: 0,
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategoryId, setActiveCategoryId] = useState("");
  const [showStickyControls, setShowStickyControls] = useState(false);
  const [customizationItem, setCustomizationItem] = useState<MenuItem | null>(null);
  const [cartConflictItem, setCartConflictItem] = useState<PendingCartAdd | null>(null);
  const [isInfoSheetVisible, setInfoSheetVisible] = useState(false);

  const restaurant = slug ? restaurantMap[slug] : undefined;
  const restaurantId = restaurant?.id ?? "";
  const currentDay =
    restaurant?.openingHours[weekdayOrder[new Date().getDay()]];
  const deferredQuery = useDeferredValue(searchQuery);

  const addItem = useCartStore((state) => state.addItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const cartRestaurantId = useCartStore((state) => state.restaurantId);
  const cartItems = useCartStore((state) => state.items);
  const cartPricing = useCartStore((state) => state.pricing);
  const appliedOfferId = useCartStore((state) => state.appliedOfferId);
  const clearCart = useCartStore((state) => state.clearCart);
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite);
  const markRestaurantViewed = useRecentlyViewedStore(
    (state) => state.markRestaurantViewed,
  );
  const submittedReviews = useReviewStore((state) => state.reviews);
  const isFavorite = useFavoritesStore((state) =>
    slug
      ? state.favoriteRestaurantIds.includes(restaurantMap[slug]?.id ?? "")
      : false,
  );

  const filteredCategories = useMemo(() => {
    if (!restaurant) {
      return [];
    }

    const query = deferredQuery.trim().toLowerCase();
    const categories = menuCategoriesByRestaurant[restaurantId] ?? [];
    const items = menuItemsByRestaurant[restaurantId] ?? [];

    return categories
      .filter((item) => item.isActive)
      .map((category) => ({
        ...category,
        items: items.filter((item) => {
          if (item.categoryId !== category.id) {
            return false;
          }

          if (!query) {
            return true;
          }

          return (
            item.name.toLowerCase().includes(query) ||
            item.description.toLowerCase().includes(query) ||
            item.tagIds.some((tag) => tag.toLowerCase().includes(query))
          );
        }),
      }));
  }, [deferredQuery, restaurant, restaurantId]);

  const popularItems = useMemo(
    () =>
      filteredCategories
        .flatMap((category) => category.items)
        .filter((item) => item.isPopular),
    [filteredCategories],
  );

  const rows = useMemo<Row[]>(() => {
    const next: Row[] = [];

    if (popularItems.length) {
      next.push({ id: "popular", kind: "popular", items: popularItems });
    }

    filteredCategories.forEach((category) => {
      if (!category.items.length) {
        return;
      }

      next.push({
        id: `section-${category.id}`,
        kind: "section",
        categoryId: category.id,
        title: category.name,
        description: category.description,
      });

      category.items.forEach((item) => {
        next.push({
          id: `item-${item.id}`,
          kind: "item",
          categoryId: category.id,
          item,
        });
      });
    });

    return next.length ? next : [{ id: "empty", kind: "empty" }];
  }, [filteredCategories, popularItems]);

  const tabItems = useMemo<TabItem[]>(
    () => [
      ...(popularItems.length ? [{ id: "popular", label: "Popular" }] : []),
      ...filteredCategories
        .filter((item) => item.items.length)
        .map((item) => ({ id: item.id, label: item.name })),
    ],
    [filteredCategories, popularItems.length],
  );

  const rowIndexByCategory = useMemo(
    () =>
      rows.reduce<Record<string, number>>((acc, row, index) => {
        if (row.kind === "popular") {
          acc.popular = index;
        }
        if (row.kind === "section") {
          acc[row.categoryId] = index;
        }
        return acc;
      }, {}),
    [rows],
  );
  const reviews = restaurant
    ? getRestaurantReviews(restaurantId, submittedReviews)
    : [];
  const reviewSummary = useMemo(() => {
    if (!restaurant) {
      return null;
    }

    return getRestaurantReviewSummary(restaurant, submittedReviews);
  }, [restaurant, submittedReviews]);

  const quantityByMenuItem = useMemo(() => {
    if (cartRestaurantId !== restaurantId) {
      return {} as Record<string, { cartItemId: string; quantity: number }>;
    }

    return cartItems.reduce<
      Record<string, { cartItemId: string; quantity: number }>
    >((acc, item) => {
      const current = acc[item.menuItemId];
      acc[item.menuItemId] = current
        ? {
            cartItemId: current.cartItemId,
            quantity: current.quantity + item.quantity,
          }
        : { cartItemId: item.id, quantity: item.quantity };
      return acc;
    }, {});
  }, [cartItems, cartRestaurantId, restaurantId]);
  const cartBelongsToRestaurant =
    cartRestaurantId === restaurantId && cartItems.length > 0;
  const cartItemCount = cartBelongsToRestaurant
    ? cartItems.reduce((total, item) => total + item.quantity, 0)
    : 0;
  const conflictingRestaurantName = cartRestaurantId
    ? (Object.values(restaurantMap).find((item) => item.id === cartRestaurantId)
        ?.name ?? "another restaurant")
    : "another restaurant";

  useEffect(() => {
    const nextId = tabItems[0]?.id ?? "";
    if (
      nextId &&
      !tabItems.some((item) => item.id === activeCategoryRef.current)
    ) {
      activeCategoryRef.current = nextId;
      setActiveCategoryId(nextId);
    }
  }, [tabItems]);

  useEffect(() => {
    if (!restaurantId) {
      return;
    }

    markRestaurantViewed(restaurantId);
  }, [markRestaurantViewed, restaurantId]);

  useEffect(() => {
    (["inline", "overlay"] as const).forEach((variant) => {
      const layout = categoryLayoutsRef.current[variant][activeCategoryId];
      const viewport = categoryViewportRef.current[variant];
      if (!layout || !viewport) {
        return;
      }
      categoryScrollRefs.current[variant]?.scrollTo({
        x: Math.max(0, layout.x - viewport / 2 + layout.width / 2),
        animated: true,
      });
    });
  }, [activeCategoryId, showStickyControls]);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken<Row>[] }) => {
      if (Date.now() < ignoreAutoSyncUntilRef.current) {
        return;
      }
      const first = viewableItems.find(
        (token) =>
          token.isViewable && token.item && token.item.kind !== "empty",
      )?.item;
      const nextId =
        first?.kind === "popular"
          ? "popular"
          : first?.kind === "section" || first?.kind === "item"
            ? first.categoryId
            : tabItems[0]?.id;
      if (nextId && nextId !== activeCategoryRef.current) {
        activeCategoryRef.current = nextId;
        setActiveCategoryId(nextId);
      }
    },
  );

  if (!restaurant || !currentDay) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <View style={styles.center}>
          <FeedbackStateCard
            icon="restaurant-outline"
            title="Restaurant not found"
            subtitle="This restaurant page is not available right now. Go back to browse and try another place."
            primaryActionLabel="Back to browse"
            onPrimaryAction={() => {
              router.replace("/browse");
            }}
            tone="neutral"
          />
        </View>
      </SafeAreaView>
    );
  }

  const activeOffer = restaurant.activeOfferIds[0]
    ? restaurantOfferMap[restaurant.activeOfferIds[0]]
    : undefined;
  const autoThresholdOffer =
    activeOffer?.applicationMode === "auto" && activeOffer.thresholdAmount
      ? activeOffer
      : undefined;
  const cartOfferProgress = getOfferProgress(autoThresholdOffer, cartPricing.subtotal);
  const isThresholdApplied =
    Boolean(autoThresholdOffer) && appliedOfferId === autoThresholdOffer?.id;
  const targetInset = insets.top + controlsHeightRef.current + 14;

  function attemptAddToCart(payload: PendingCartAdd) {
    if (
      cartItems.length &&
      cartRestaurantId &&
      cartRestaurantId !== restaurantId
    ) {
      setCartConflictItem(payload);
      return;
    }

    addItem({
      menuItemId: payload.item.id,
      quantity: payload.quantity ?? 1,
      selectedAddOns: payload.selectedAddOns,
      selectedVariants: payload.selectedVariants,
    });
  }

  function handleOpenCustomization(item: MenuItem) {
    setCustomizationItem(item);
  }

  function handleIncrease(item: MenuItem) {
    if (item.addOnGroupIds.length || item.variantGroupIds.length) {
      handleOpenCustomization(item);
      return;
    }

    attemptAddToCart({ item, quantity: 1 });
  }

  function handleDecrease(item: MenuItem) {
    const current = quantityByMenuItem[item.id];
    if (!current) {
      return;
    }
    updateQuantity(current.cartItemId, current.quantity - 1);
  }

  function handlePressCategory(categoryId: string) {
    const index = rowIndexByCategory[categoryId];
    if (typeof index !== "number") {
      return;
    }
    ignoreAutoSyncUntilRef.current = Date.now() + 700;
    activeCategoryRef.current = categoryId;
    setActiveCategoryId(categoryId);
    listRef.current?.scrollToIndex({
      index,
      animated: true,
      viewOffset: targetInset,
    });
  }

  function handleConfirmReplaceCart() {
    if (!cartConflictItem) {
      return;
    }

    clearCart();
    addItem({
      menuItemId: cartConflictItem.item.id,
      quantity: cartConflictItem.quantity ?? 1,
      selectedAddOns: cartConflictItem.selectedAddOns,
      selectedVariants: cartConflictItem.selectedVariants,
    });
    setCartConflictItem(null);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <AnimatedFlatList
        ref={listRef}
        data={rows}
        keyExtractor={(item: Row) => item.id}
        showsVerticalScrollIndicator={false}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={8}
        removeClippedSubviews
        contentContainerStyle={[
          styles.listContent,
          cartBelongsToRestaurant && styles.listContentWithCart,
        ]}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          {
            useNativeDriver: true,
            listener: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
              const offsetY = event.nativeEvent.contentOffset.y;
              const nextShow =
                controlsYRef.current > 0 &&
                offsetY >= Math.max(0, controlsYRef.current - insets.top);
              if (overlayVisibleRef.current !== nextShow) {
                overlayVisibleRef.current = nextShow;
                setShowStickyControls(nextShow);
              }
            },
          },
        )}
        scrollEventThrottle={16}
        viewabilityConfig={{ itemVisiblePercentThreshold: 45 }}
        onViewableItemsChanged={onViewableItemsChanged.current}
        onScrollToIndexFailed={(info: {
          averageItemLength: number;
          index: number;
        }) => {
          listRef.current?.scrollToOffset({
            offset: Math.max(
              0,
              info.averageItemLength * info.index - targetInset,
            ),
            animated: true,
          });
          setTimeout(
            () =>
              listRef.current?.scrollToIndex({
                index: info.index,
                animated: true,
                viewOffset: targetInset,
              }),
            140,
          );
        }}
        ListHeaderComponent={
          <View>
            <View style={styles.hero}>
              <Animated.View
                style={[
                  styles.heroImageWrap,
                  {
                    transform: [
                      {
                        translateY: scrollY.interpolate({
                          inputRange: [-180, 0, 220],
                          outputRange: [-48, 0, 72],
                          extrapolate: "clamp",
                        }),
                      },
                      {
                        scale: scrollY.interpolate({
                          inputRange: [-180, 0],
                          outputRange: [1.14, 1],
                          extrapolateLeft: "extend",
                          extrapolateRight: "clamp",
                        }),
                      },
                    ],
                  },
                ]}
              >
                <Image
                  source={restaurant.coverImage}
                  style={styles.heroImage}
                  contentFit="cover"
                  transition={180}
                  cachePolicy="memory-disk"
                />
              </Animated.View>
              <View style={styles.heroShade} />
              <View style={styles.heroTopRow}>
                <Pressable
                  style={styles.heroButton}
                  onPress={() => router.back()}
                >
                  <Ionicons name="chevron-back" size={20} color={colors.ink} />
                </Pressable>
                <Pressable
                  style={styles.heroButton}
                  onPress={() => toggleFavorite(restaurant.id)}
                >
                  <Ionicons
                    name={isFavorite ? "heart" : "heart-outline"}
                    size={18}
                    color={isFavorite ? colors.rose : colors.ink}
                  />
                </Pressable>
              </View>
              <View style={styles.heroBottomRow}>
                <View
                  style={[
                    styles.statePill,
                    !restaurant.isOpen && styles.statePillClosed,
                  ]}
                >
                  <Text
                    style={[
                      styles.statePillText,
                      !restaurant.isOpen && styles.statePillTextClosed,
                    ]}
                  >
                    {restaurant.isOpen ? "Open now" : "Closed now"}
                  </Text>
                </View>
                {activeOffer ? (
                  <Text style={styles.offerPill}>{activeOffer.title}</Text>
                ) : null}
              </View>
            </View>

            <View style={styles.infoCard}>
              <View style={styles.infoTopRow}>
                <Image
                  source={restaurant.logo}
                  style={styles.restaurantLogo}
                  contentFit="cover"
                  transition={120}
                  cachePolicy="memory-disk"
                />
                <View style={styles.infoCopy}>
                  <Text style={styles.title}>{restaurant.name}</Text>
                  <Text style={styles.subtitle}>{restaurant.description}</Text>
                </View>
              </View>
              <View style={styles.infoBadgeRow}>
                {restaurant.cuisines.slice(0, 2).map((cuisine) => (
                  <View key={cuisine} style={styles.infoBadge}>
                    <Text style={styles.infoBadgeText}>{cuisine}</Text>
                  </View>
                ))}
                {restaurant.isFeatured ? (
                  <View style={[styles.infoBadge, styles.infoBadgeFeatured]}>
                    <Ionicons name="sparkles-outline" size={12} color={colors.rose} />
                    <Text
                      style={[styles.infoBadgeText, styles.infoBadgeTextFeatured]}
                    >
                      Featured
                    </Text>
                  </View>
                ) : null}
              </View>
              <View style={styles.statsGrid}>
                <InfoStatCard
                  icon="star"
                  label="Rating"
                  value={`${formatRating(restaurant.ratingAverage)} (${formatCompactCount(
                    restaurant.ratingCount,
                  )})`}
                />
                <InfoStatCard
                  icon="time-outline"
                  label="Delivery time"
                  value={formatEta(restaurant.estimatedDeliveryTimeMinutes)}
                />
                <InfoStatCard
                  icon="bicycle-outline"
                  label="Delivery fee"
                  value={formatDeliveryFee(restaurant.deliveryFee)}
                />
                <InfoStatCard
                  icon="pricetag-outline"
                  label="Starts from"
                  value={formatCurrency(restaurant.priceStartsFrom)}
                />
              </View>
              <View style={styles.infoFooterRow}>
                <MetaChip
                  icon="location-outline"
                  text={restaurant.address}
                />
                <MetaChip
                  icon="alarm-outline"
                  text={`${formatTime12Hour(currentDay.open)} - ${formatTime12Hour(
                    currentDay.close,
                  )}`}
                />
              </View>
              <Pressable
                style={styles.reviewsLinkCard}
                onPress={() => {
                  router.push(`/restaurant/${restaurant.slug}/reviews`);
                }}
              >
                <View style={styles.reviewsLinkCopy}>
                  <View style={styles.reviewsLinkTitleRow}>
                    <Ionicons
                      name="chatbubble-ellipses-outline"
                      size={16}
                      color={colors.coral}
                    />
                    <Text style={styles.reviewsLinkTitle}>Customer reviews</Text>
                  </View>
                  <Text style={styles.reviewsLinkSubtitle}>
                    {reviews.length
                      ? `${formatRating(reviewSummary?.average ?? restaurant.ratingAverage)} · ${formatCompactCount(
                          reviewSummary?.count ?? restaurant.ratingCount,
                        )} ratings`
                      : "No reviews yet"}
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.muted}
                />
              </Pressable>
              <Pressable
                style={styles.moreInfoButton}
                onPress={() => {
                  setInfoSheetVisible(true);
                }}
              >
                <Ionicons
                  name="information-circle-outline"
                  size={16}
                  color={colors.ink}
                />
                <Text style={styles.moreInfoButtonText}>Restaurant info</Text>
              </Pressable>
            </View>

            <View style={styles.menuIntro}>
              <Text style={styles.menuTitle}>Menu</Text>
              <Text style={styles.menuSubtitle}>
                Search dishes or jump straight to a category.
              </Text>
            </View>

            <View
              style={styles.controlsWrap}
              onLayout={(event) => {
                controlsYRef.current = event.nativeEvent.layout.y;
                controlsHeightRef.current = event.nativeEvent.layout.height;
              }}
            >
              <ControlsBar
                variant="inline"
                activeCategoryId={activeCategoryId}
                searchQuery={searchQuery}
                tabItems={tabItems}
                onChangeSearch={setSearchQuery}
                onPressCategory={handlePressCategory}
                onAttachScrollRef={(variant, ref) => {
                  categoryScrollRefs.current[variant] = ref;
                }}
                onLayoutTab={(variant, id, layout) => {
                  categoryLayoutsRef.current[variant][id] = layout;
                }}
                onViewportLayout={(variant, width) => {
                  categoryViewportRef.current[variant] = width;
                }}
              />
            </View>
          </View>
        }
        renderItem={({ item }: { item: Row }) => {
          if (item.kind === "popular") {
            return (
              <View style={styles.sectionWrap}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionTitleRow}>
                    <Ionicons name="flame" size={15} color={colors.coral} />
                    <Text style={styles.sectionHeaderTitle}>Popular</Text>
                  </View>
                  <Text style={styles.sectionHeaderSubtitle}>
                    Most ordered right now
                  </Text>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.popularRow}
                >
                  {item.items.map((popularItem) => {
                    const current = quantityByMenuItem[popularItem.id];

                    return (
                      <PopularItemCard
                        key={popularItem.id}
                        item={popularItem}
                        quantity={current?.quantity ?? 0}
                        isRestaurantOpen={restaurant.isOpen}
                        onPressIncrease={handleIncrease}
                        onPressDecrease={handleDecrease}
                        onPressCard={handleOpenCustomization}
                      />
                    );
                  })}
                </ScrollView>
              </View>
            );
          }
          if (item.kind === "section") {
            return (
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionHeaderTitle}>{item.title}</Text>
                {item.description ? (
                  <Text style={styles.sectionHeaderSubtitle}>
                    {item.description}
                  </Text>
                ) : null}
              </View>
            );
          }
          if (item.kind === "item") {
            const current = quantityByMenuItem[item.item.id];
            return (
              <View style={styles.menuItemWrap}>
                <MenuItemCard
                  item={item.item}
                  isRestaurantOpen={restaurant.isOpen}
                  quantity={current?.quantity ?? 0}
                  onPressIncrease={handleIncrease}
                  onPressDecrease={handleDecrease}
                  onPressCard={handleOpenCustomization}
                />
              </View>
            );
          }
          return (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No items found</Text>
              <Text style={styles.emptySubtitle}>
                Try another search or another category.
              </Text>
            </View>
          );
        }}
      />

      {showStickyControls ? (
        <View style={[styles.overlayWrap, { top: insets.top }]}>
          <View style={styles.overlayBar}>
            <ControlsBar
              variant="overlay"
              activeCategoryId={activeCategoryId}
              searchQuery={searchQuery}
              tabItems={tabItems}
              onChangeSearch={setSearchQuery}
              onPressCategory={handlePressCategory}
              onAttachScrollRef={(variant, ref) => {
                categoryScrollRefs.current[variant] = ref;
              }}
              onLayoutTab={(variant, id, layout) => {
                categoryLayoutsRef.current[variant][id] = layout;
              }}
              onViewportLayout={(variant, width) => {
                categoryViewportRef.current[variant] = width;
              }}
            />
          </View>
        </View>
      ) : null}

      {cartBelongsToRestaurant ? (
        <View
          style={[
            styles.cartBarWrap,
            {
              paddingBottom: Math.max(insets.bottom, 12),
            },
          ]}
        >
          <Pressable
            style={styles.cartBar}
            onPress={() => {
              router.push("/(tabs)/cart");
            }}
          >
            <View style={styles.cartBarGlow} />
            <View style={styles.cartBarCopy}>
              <Text style={styles.cartBarTitle}>
                {cartItemCount} items in cart
              </Text>
              <Text style={styles.cartBarSubtitle}>
                {restaurant.name} • {formatCurrency(cartPricing.total)}
              </Text>
              {autoThresholdOffer ? (
                <>
                  <View style={styles.cartBarOfferTrack}>
                    <View
                      style={[
                        styles.cartBarOfferFill,
                        isThresholdApplied && styles.cartBarOfferFillActive,
                        {
                          width: `${cartOfferProgress.progress * 100}%`,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.cartBarOfferText}>
                    {isThresholdApplied
                      ? getOfferUnlockedText(autoThresholdOffer)
                      : cartOfferProgress.isUnlocked
                        ? `${getOfferRewardText(autoThresholdOffer)} is ready`
                      : `Add ${formatCurrency(cartOfferProgress.remaining)} more to unlock ${getOfferRewardText(autoThresholdOffer)}`}
                  </Text>
                </>
              ) : null}
            </View>
            <View style={styles.cartBarAction}>
              <Text style={styles.cartBarActionText}>View cart</Text>
              <Ionicons name="arrow-forward" size={16} color={colors.surface} />
            </View>
          </Pressable>
        </View>
      ) : null}

      {cartConflictItem ? (
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFillObject}
            onPress={() => {
              setCartConflictItem(null);
            }}
          />
          <View style={styles.modalCard}>
            <View style={styles.modalGlow} />
            <View style={styles.modalBadge}>
              <Ionicons name="sparkles" size={14} color={colors.rose} />
              <Text style={styles.modalBadgeText}>Cart switch</Text>
            </View>
            <Text style={styles.modalTitle}>Start a fresh cart?</Text>
            <Text style={styles.modalText}>
              Your cart already has items from {conflictingRestaurantName}. Add
              this item to start a new cart for {restaurant.name}.
            </Text>
            <View style={styles.modalPreviewRow}>
              <Image
                source={cartConflictItem.item.image}
                style={styles.modalPreviewImage}
                contentFit="cover"
                transition={120}
                cachePolicy="memory-disk"
              />
              <View style={styles.modalPreviewCopy}>
                <Text style={styles.modalPreviewTitle}>
                  {cartConflictItem.item.name}
                </Text>
                <Text style={styles.modalPreviewSubtitle}>
                  {formatCurrency(
                    (cartConflictItem.item.discountedPrice ??
                      cartConflictItem.item.basePrice) +
                      getSelectedAddOnPrice(cartConflictItem.selectedAddOns ?? []) +
                      getSelectedVariantPrice(cartConflictItem.selectedVariants ?? []),
                  )}
                </Text>
              </View>
            </View>
            <View style={styles.modalActions}>
              <Pressable
                style={styles.modalSecondaryButton}
                onPress={() => {
                  setCartConflictItem(null);
                }}
              >
                <Text style={styles.modalSecondaryButtonText}>
                  Keep current cart
                </Text>
              </Pressable>
              <Pressable
                style={styles.modalPrimaryButton}
                onPress={handleConfirmReplaceCart}
              >
                <Text style={styles.modalPrimaryButtonText}>
                  Replace and add
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      ) : null}

      <Modal
        visible={isInfoSheetVisible}
        animationType="slide"
        transparent
        onRequestClose={() => {
          setInfoSheetVisible(false);
        }}
      >
        <View style={styles.sheetBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFillObject}
            onPress={() => {
              setInfoSheetVisible(false);
            }}
          />
          <View
            style={[
              styles.infoSheet,
              { paddingBottom: Math.max(insets.bottom, spacing.md) },
            ]}
          >
            <View style={styles.infoSheetHandle} />
            <View style={styles.infoSheetHeader}>
              <Text style={styles.infoSheetTitle}>Restaurant info</Text>
              <Pressable
                style={styles.infoSheetClose}
                onPress={() => {
                  setInfoSheetVisible(false);
                }}
              >
                <Ionicons name="close" size={18} color={colors.ink} />
              </Pressable>
            </View>

            <View style={styles.infoSheetCard}>
              <InfoSheetRow
                icon="location-outline"
                label="Address"
                value={restaurant.address}
              />
              <InfoSheetRow
                icon="bicycle-outline"
                label="Delivery fee"
                value={formatDeliveryFee(restaurant.deliveryFee)}
              />
              <InfoSheetRow
                icon="wallet-outline"
                label="Minimum order"
                value={formatCurrency(restaurant.minimumOrder)}
              />
              <InfoSheetRow
                icon="time-outline"
                label="Opening hours"
                value={`${formatTime12Hour(currentDay.open)} - ${formatTime12Hour(
                  currentDay.close,
                )}`}
              />
            </View>

            <View style={styles.infoSheetCard}>
              <Text style={styles.infoSheetSectionTitle}>Service areas</Text>
              <View style={styles.infoSheetChipWrap}>
                {restaurant.serviceAreas.map((area) => (
                  <View key={area} style={styles.infoSheetChip}>
                    <Text style={styles.infoSheetChipText}>{area}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.infoSheetCard}>
              <Text style={styles.infoSheetSectionTitle}>What people like</Text>
              <View style={styles.infoSheetChipWrap}>
                {restaurant.tags.map((tag) => (
                  <View key={tag} style={styles.infoSheetChip}>
                    <Text style={styles.infoSheetChipText}>{tag}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </View>
      </Modal>

      <ItemCustomizationSheet
        visible={Boolean(customizationItem)}
        item={customizationItem}
        onClose={() => {
          setCustomizationItem(null);
        }}
        onSubmit={({
          item,
          quantity,
          selectedAddOns,
          selectedVariants,
        }) => {
          attemptAddToCart({
            item,
            quantity,
            selectedAddOns,
            selectedVariants,
          });
          setCustomizationItem(null);
        }}
      />
    </SafeAreaView>
  );
}

function ControlsBar({
  variant,
  activeCategoryId,
  searchQuery,
  tabItems,
  onChangeSearch,
  onPressCategory,
  onAttachScrollRef,
  onLayoutTab,
  onViewportLayout,
}: {
  variant: "inline" | "overlay";
  activeCategoryId: string;
  searchQuery: string;
  tabItems: TabItem[];
  onChangeSearch: (value: string) => void;
  onPressCategory: (id: string) => void;
  onAttachScrollRef: (
    variant: "inline" | "overlay",
    ref: ScrollView | null,
  ) => void;
  onLayoutTab: (
    variant: "inline" | "overlay",
    id: string,
    layout: { x: number; width: number },
  ) => void;
  onViewportLayout: (variant: "inline" | "overlay", width: number) => void;
}) {
  return (
    <View style={styles.controlsCard}>
      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color={colors.muted} />
        <TextInput
          value={searchQuery}
          onChangeText={onChangeSearch}
          placeholder="Search menu items..."
          placeholderTextColor={colors.muted}
          style={styles.searchInput}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
        />
        {searchQuery.trim().length ? (
          <Pressable
            onPress={() => {
              onChangeSearch("");
            }}
            style={styles.searchClearButton}
          >
            <Ionicons name="close" size={15} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>
      <ScrollView
        ref={(ref) => onAttachScrollRef(variant, ref)}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryRow}
        keyboardShouldPersistTaps="handled"
        onLayout={(event) =>
          onViewportLayout(variant, event.nativeEvent.layout.width)
        }
      >
        {tabItems.map((tab) => {
          const isActive = activeCategoryId === tab.id;
          return (
            <Pressable
              key={`${variant}-${tab.id}`}
              style={[
                styles.categoryChip,
                isActive && styles.categoryChipActive,
              ]}
              onPress={() => onPressCategory(tab.id)}
              onLayout={(event) =>
                onLayoutTab(variant, tab.id, {
                  x: event.nativeEvent.layout.x,
                  width: event.nativeEvent.layout.width,
                })
              }
            >
              <Text
                style={[
                  styles.categoryChipText,
                  isActive && styles.categoryChipTextActive,
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

function InfoStatCard({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoStatCard}>
      <View style={styles.infoStatIcon}>
        <Ionicons name={icon} size={15} color={colors.coral} />
      </View>
      <View style={styles.infoStatCopy}>
        <Text style={styles.infoStatLabel}>{label}</Text>
        <Text style={styles.infoStatValue} numberOfLines={1}>
          {value}
        </Text>
      </View>
    </View>
  );
}

function MetaChip({
  icon,
  text,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
}) {
  return (
    <View style={styles.metaChip}>
      <Ionicons name={icon} size={13} color={colors.ink} />
      <Text style={styles.metaChipText}>{text}</Text>
    </View>
  );
}

function InfoSheetRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoSheetRow}>
      <View style={styles.infoSheetRowIcon}>
        <Ionicons name={icon} size={15} color={colors.coral} />
      </View>
      <View style={styles.infoSheetRowCopy}>
        <Text style={styles.infoSheetRowLabel}>{label}</Text>
        <Text style={styles.infoSheetRowValue}>{value}</Text>
      </View>
    </View>
  );
}

function PopularItemCard({
  item,
  quantity,
  isRestaurantOpen,
  onPressIncrease,
  onPressDecrease,
  onPressCard,
}: {
  item: MenuItem;
  quantity: number;
  isRestaurantOpen: boolean;
  onPressIncrease: (item: MenuItem) => void;
  onPressDecrease: (item: MenuItem) => void;
  onPressCard?: (item: MenuItem) => void;
}) {
  const isDisabled = !isRestaurantOpen || !item.isAvailable;
  const effectivePrice = item.discountedPrice ?? item.basePrice;
  const isCustomizable =
    item.addOnGroupIds.length > 0 || item.variantGroupIds.length > 0;

  return (
    <Pressable
      disabled={!isCustomizable || isDisabled}
      onPress={() => {
        onPressCard?.(item);
      }}
      style={[styles.popularCard, isDisabled && styles.popularCardMuted]}
    >
      <Image
        source={item.image}
        style={styles.popularImage}
        contentFit="cover"
        transition={120}
        cachePolicy="memory-disk"
      />
      <Text numberOfLines={1} style={styles.popularTitle}>
        {item.name}
      </Text>
      <View style={styles.popularFooter}>
        <View style={styles.popularPriceBlock}>
          <Text style={styles.popularPrice}>
            {isCustomizable
              ? `Starts from ${formatCurrency(effectivePrice)}`
              : formatCurrency(effectivePrice)}
          </Text>
          {isCustomizable && quantity > 0 ? (
            <Text style={styles.popularAddedText}>{quantity} added</Text>
          ) : null}
        </View>

        {quantity > 0 ? (
          <View style={styles.popularQuantityControl}>
            <Pressable
              disabled={isDisabled}
              onPress={() => {
                onPressDecrease(item);
              }}
              style={[
                styles.popularIconButton,
                isDisabled && styles.popularIconButtonDisabled,
              ]}
            >
              <Ionicons
                name={quantity === 1 ? "trash-outline" : "remove"}
                size={14}
                color={isDisabled ? colors.muted : colors.ink}
              />
            </Pressable>

            <Text style={styles.popularQuantityText}>{quantity}</Text>

            <Pressable
              disabled={isDisabled}
              onPress={() => {
                onPressIncrease(item);
              }}
              style={[
                styles.popularIconButton,
                styles.popularIconButtonPrimary,
                isDisabled && styles.popularIconButtonDisabled,
              ]}
            >
              <Ionicons
                name="add"
                size={14}
                color={isDisabled ? colors.muted : colors.surface}
              />
            </Pressable>
          </View>
        ) : (
          <Pressable
            disabled={isDisabled}
            onPress={() => {
              onPressIncrease(item);
            }}
            style={[
              styles.popularAddButton,
              isDisabled && styles.popularIconButtonDisabled,
            ]}
          >
            <Ionicons
              name="add"
              size={15}
              color={isDisabled ? colors.muted : colors.surface}
            />
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.shell },
  listContent: { paddingBottom: spacing.xxxl },
  listContentWithCart: { paddingBottom: 180 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  missingTitle: { ...typography.title, color: colors.ink },
  hero: {
    height: 188,
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    borderRadius: radius.xxl,
    overflow: "hidden",
    backgroundColor: colors.surfaceMuted,
  },
  heroImageWrap: { ...StyleSheet.absoluteFillObject },
  heroImage: { width: "100%", height: "100%" },
  heroShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(19, 24, 38, 0.18)",
  },
  heroTopRow: {
    position: "absolute",
    top: spacing.md,
    left: spacing.md,
    right: spacing.md,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  heroBottomRow: {
    position: "absolute",
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md + 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  heroButton: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.92)",
  },
  statePill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,0.94)",
  },
  statePillClosed: { backgroundColor: "rgba(231, 139, 39, 0.92)" },
  statePillText: { ...typography.caption, color: colors.ink },
  statePillTextClosed: { color: colors.surface },
  offerPill: {
    ...typography.caption,
    color: colors.surface,
    backgroundColor: "rgba(255,99,146,0.88)",
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  infoCard: {
    marginHorizontal: spacing.lg,
    marginTop: -18,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    gap: spacing.xs,
    ...shadows.card,
  },
  infoTopRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  infoCopy: { flex: 1, gap: spacing.xs },
  restaurantLogo: {
    width: 52,
    height: 52,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  title: { fontSize: 22, lineHeight: 28, fontWeight: "800", color: colors.ink },
  subtitle: { fontSize: 13, lineHeight: 18, fontWeight: "500", color: colors.muted },
  infoBadgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  infoBadge: {
    minHeight: 30,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
    backgroundColor: "#FFF2E9",
  },
  infoBadgeFeatured: {
    backgroundColor: "#FFE8F0",
  },
  infoBadgeText: {
    ...typography.caption,
    color: colors.ink,
  },
  infoBadgeTextFeatured: {
    color: colors.rose,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  infoStatCard: {
    minWidth: "47%",
    flex: 1,
    minHeight: 54,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
    gap: spacing.xs,
    flexDirection: "row",
    alignItems: "center",
  },
  infoStatIcon: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  infoStatCopy: {
    flex: 1,
    gap: 1,
  },
  infoStatLabel: {
    ...typography.caption,
    color: colors.muted,
    textTransform: "uppercase",
    letterSpacing: 0.25,
  },
  infoStatValue: {
    ...typography.small,
    color: colors.ink,
  },
  infoFooterRow: {
    gap: spacing.xs,
  },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
  },
  metaChipText: { ...typography.small, color: colors.ink },
  reviewsLinkCard: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radius.xl,
    backgroundColor: "#FFF5EE",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: "rgba(255,122,89,0.08)",
  },
  reviewsLinkCopy: {
    flex: 1,
    gap: 2,
  },
  reviewsLinkTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  reviewsLinkTitle: {
    ...typography.label,
    color: colors.ink,
  },
  reviewsLinkSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  moreInfoButton: {
    alignSelf: "flex-start",
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    backgroundColor: colors.surfaceMuted,
  },
  moreInfoButtonText: {
    ...typography.label,
    color: colors.ink,
  },
  menuIntro: { paddingHorizontal: spacing.lg, paddingTop: spacing.xl, gap: 2 },
  menuTitle: { ...typography.title, color: colors.ink },
  menuSubtitle: { ...typography.body, color: colors.muted },
  controlsWrap: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  controlsCard: {
    gap: spacing.sm,
  },
  searchBar: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  searchInput: { flex: 1, ...typography.body, color: colors.ink },
  searchClearButton: {
    width: 30,
    height: 30,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  categoryRow: {
    gap: spacing.sm,
    paddingRight: spacing.xl,
    paddingTop: 2,
  },
  categoryChip: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: "rgba(255,122,89,0.1)",
  },
  categoryChipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  categoryChipText: { ...typography.label, color: "#6F645E" },
  categoryChipTextActive: { color: colors.surface },
  overlayWrap: { position: "absolute", left: 0, right: 0, zIndex: 40 },
  overlayBar: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    backgroundColor: "rgba(255,248,244,0.98)",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,122,89,0.08)",
    ...shadows.soft,
  },
  cartBarWrap: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    bottom: 0,
  },
  cartBar: {
    overflow: "hidden",
    borderRadius: radius.xxl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.rose,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    ...shadows.card,
  },
  cartBarGlow: {
    position: "absolute",
    top: -28,
    right: -20,
    width: 118,
    height: 118,
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  cartBarCopy: { flex: 1, gap: 2 },
  cartBarTitle: { ...typography.label, color: colors.surface },
  cartBarSubtitle: { ...typography.small, color: "rgba(255,255,255,0.84)" },
  cartBarOfferText: {
    ...typography.caption,
    color: "rgba(255,255,255,0.92)",
    marginTop: 2,
  },
  cartBarOfferTrack: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,0.18)",
    overflow: "hidden",
    marginTop: 4,
  },
  cartBarOfferFill: {
    height: "100%",
    borderRadius: radius.full,
    backgroundColor: colors.amber,
  },
  cartBarOfferFillActive: {
    backgroundColor: colors.success,
  },
  cartBarAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  cartBarActionText: { ...typography.label, color: colors.surface },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 60,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(22, 27, 38, 0.38)",
    paddingHorizontal: spacing.lg,
  },
  sheetBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(18, 24, 35, 0.34)",
  },
  infoSheet: {
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    backgroundColor: "#FFF8F4",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  infoSheetHandle: {
    alignSelf: "center",
    width: 56,
    height: 5,
    borderRadius: radius.full,
    backgroundColor: "#FFD6E4",
  },
  infoSheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  infoSheetTitle: {
    ...typography.display,
    color: colors.ink,
  },
  infoSheetClose: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFE8F0",
  },
  infoSheetCard: {
    padding: spacing.md,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    gap: spacing.sm,
    ...shadows.soft,
  },
  infoSheetSectionTitle: {
    ...typography.label,
    color: colors.ink,
  },
  infoSheetRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  infoSheetRowIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF1E8",
  },
  infoSheetRowCopy: {
    flex: 1,
    gap: 2,
  },
  infoSheetRowLabel: {
    ...typography.caption,
    color: colors.coral,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  infoSheetRowValue: {
    ...typography.body,
    color: colors.ink,
  },
  infoSheetChipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  infoSheetChip: {
    minHeight: 34,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  infoSheetChipText: {
    ...typography.small,
    color: colors.ink,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    padding: spacing.lg,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    gap: spacing.md,
    overflow: "hidden",
    ...shadows.card,
  },
  modalGlow: {
    position: "absolute",
    top: -42,
    right: -26,
    width: 132,
    height: 132,
    borderRadius: radius.full,
    backgroundColor: "rgba(255, 99, 146, 0.16)",
  },
  modalBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: "#FFE8F0",
  },
  modalBadgeText: { ...typography.caption, color: colors.rose },
  modalTitle: { ...typography.title, color: colors.ink },
  modalText: { ...typography.body, color: colors.muted },
  modalPreviewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
  },
  modalPreviewImage: {
    width: 54,
    height: 54,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  modalPreviewCopy: { flex: 1, gap: 2 },
  modalPreviewTitle: { ...typography.label, color: colors.ink },
  modalPreviewSubtitle: { ...typography.small, color: colors.muted },
  modalActions: { gap: spacing.sm },
  modalSecondaryButton: {
    minHeight: 48,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  modalSecondaryButtonText: { ...typography.label, color: colors.ink },
  modalPrimaryButton: {
    minHeight: 50,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.rose,
  },
  modalPrimaryButtonText: { ...typography.label, color: colors.surface },
  sectionWrap: { paddingTop: spacing.md, gap: spacing.sm },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  popularRow: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    paddingRight: spacing.xl,
  },
  popularCard: {
    width: 184,
    padding: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    gap: spacing.sm,
    ...shadows.soft,
  },
  popularCardMuted: { opacity: 0.72 },
  popularImage: {
    width: "100%",
    height: 110,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
  },
  popularPriceBlock: {
    flex: 1,
    gap: 2,
  },
  popularTitle: { ...typography.label, color: colors.ink },
  popularPrice: { ...typography.small, color: colors.coral },
  popularAddedText: { ...typography.caption, color: colors.muted },
  popularFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  popularAddButton: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.rose,
  },
  popularQuantityControl: {
    minWidth: 96,
    height: 36,
    paddingHorizontal: 4,
    borderRadius: radius.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFF1E8",
  },
  popularIconButton: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  popularIconButtonPrimary: { backgroundColor: colors.rose },
  popularIconButtonDisabled: { backgroundColor: colors.surfaceMuted },
  popularQuantityText: {
    ...typography.label,
    color: colors.ink,
    minWidth: 20,
    textAlign: "center",
  },
  sectionHeader: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.sm,
    gap: 4,
  },
  sectionHeaderTitle: { ...typography.title, color: colors.ink },
  sectionHeaderSubtitle: { ...typography.body, color: colors.muted },
  menuItemWrap: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  emptyCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    borderRadius: radius.xxl,
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  emptyTitle: { ...typography.label, color: colors.ink },
  emptySubtitle: {
    ...typography.body,
    color: colors.muted,
    textAlign: "center",
  },
  reviewsSection: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.xl,
    marginBottom: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.xxl,
    backgroundColor: "#FFF1E7",
    gap: spacing.md,
  },
  reviewsHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  reviewsCopy: { flex: 1, minWidth: 210, gap: 2 },
  reviewsKicker: {
    ...typography.caption,
    color: colors.coral,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  reviewsTitle: { ...typography.title, color: colors.ink },
  reviewsSubtitle: { ...typography.body, color: colors.muted },
  reviewsScoreCard: {
    minWidth: 112,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    alignItems: "center",
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  reviewsScoreValue: {
    fontSize: 28,
    lineHeight: 32,
    fontWeight: "800",
    color: colors.ink,
  },
  reviewsScoreLabel: {
    ...typography.small,
    color: colors.muted,
    textAlign: "center",
  },
  reviewList: { gap: spacing.sm },
  reviewCard: {
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    gap: spacing.sm,
    ...shadows.soft,
  },
  reviewCardTopRow: { flexDirection: "row", alignItems: "flex-start" },
  reviewIdentityRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    flex: 1,
  },
  reviewAvatar: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFE0D1",
  },
  reviewAvatarText: { ...typography.label, color: colors.coral },
  reviewIdentityCopy: { flex: 1, gap: 6 },
  reviewNameRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacing.xs,
  },
  reviewName: { ...typography.label, color: colors.ink },
  reviewVerifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: "#FFF1E8",
  },
  reviewVerifiedText: { ...typography.caption, color: colors.coral },
  reviewMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  reviewStars: { flexDirection: "row", gap: 2 },
  reviewDate: { ...typography.small, color: colors.muted },
  reviewText: { ...typography.body, color: colors.ink },
  seeAllReviewsButton: {
    alignSelf: "flex-start",
    minHeight: 42,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  seeAllReviewsText: { ...typography.label, color: colors.coral },
  reviewEmptyCard: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    borderRadius: radius.xl,
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  reviewEmptyTitle: { ...typography.label, color: colors.ink },
  reviewEmptySubtitle: {
    ...typography.body,
    color: colors.muted,
    textAlign: "center",
  },
});
