import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useMemo } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { FeedbackStateCard } from "@/src/components/ui/feedback-state-card";
import { restaurantByIdMap } from "@/src/data/customer-home";
import {
  formatCompactCount,
  formatCurrency,
  formatDeliveryFee,
  formatEta,
  formatRating,
} from "@/src/lib/format";
import { useFavoritesStore } from "@/src/store/favorites-store";
import { useCartStore } from "@/src/store/cart-store";
import { useOrderStore } from "@/src/store/order-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";

export function SavedScreen() {
  const favoriteRestaurantIds = useFavoritesStore(
    (state) => state.favoriteRestaurantIds,
  );
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite);
  const orders = useOrderStore((state) => state.orders);
  const reorderFromOrder = useCartStore((state) => state.reorderFromOrder);

  const favoriteRestaurants = useMemo(
    () =>
      favoriteRestaurantIds
        .map((id) => restaurantByIdMap[id])
        .filter(Boolean),
    [favoriteRestaurantIds],
  );

  const reorderEntries = useMemo(() => {
    const delivered = orders.filter((order) => order.status === "delivered");
    const seen = new Set<string>();

    return delivered
      .map((order) => ({
        order,
        restaurant: restaurantByIdMap[order.restaurantId],
      }))
      .filter((entry) => {
        if (!entry.restaurant || seen.has(entry.restaurant.id)) {
          return false;
        }

        seen.add(entry.restaurant.id);
        return true;
      })
      .slice(0, 4);
  }, [orders]);

  const activeOrders = orders.filter((order) => order.status !== "delivered").length;

  function handleQuickReorder(orderId: string) {
    const order = orders.find((item) => item.id === orderId);

    if (!order) {
      return;
    }

    const result = reorderFromOrder(order);

    if (!result.addedCount) {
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

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.hero}>
          <View style={styles.heroGlowPrimary} />
          <View style={styles.heroGlowSecondary} />

          <View style={styles.headerRow}>
            <Pressable
              style={styles.backButton}
              onPress={() => {
                router.back();
              }}
            >
              <Ionicons name="chevron-back" size={20} color={colors.ink} />
            </Pressable>
            <View style={styles.headerCopy}>
              <Text style={styles.kicker}>Saved</Text>
              <Text style={styles.title}>Your repeat-order zone</Text>
              <Text style={styles.subtitle}>
                Keep your favorites close and jump back into the restaurants you trust.
              </Text>
            </View>
          </View>

          <View style={styles.overviewGrid}>
            <OverviewCard
              icon="heart-outline"
              value={`${favoriteRestaurants.length}`}
              label="Favorites"
              caption="Saved restaurants"
            />
            <OverviewCard
              icon="refresh-outline"
              value={`${reorderEntries.length}`}
              label="Order again"
              caption="Delivered picks"
            />
            <OverviewCard
              icon="receipt-outline"
              value={`${activeOrders}`}
              label="Active"
              caption="Orders in progress"
            />
            <OverviewCard
              icon="star-outline"
              value={
                favoriteRestaurants.length
                  ? formatRating(
                      favoriteRestaurants.reduce(
                        (total, restaurant) => total + restaurant.ratingAverage,
                        0,
                      ) / favoriteRestaurants.length,
                    )
                  : "0.0"
              }
              label="Average"
              caption="Favorite rating"
            />
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Saved restaurants</Text>
            <Text style={styles.sectionSubtitle}>
              Places you liked and may want to revisit
            </Text>
          </View>

          {favoriteRestaurants.length ? (
            <View style={styles.favoritesList}>
              {favoriteRestaurants.map((restaurant) => (
                <Pressable
                  key={restaurant.id}
                  style={styles.favoriteCard}
                  onPress={() => {
                    router.push(`/restaurant/${restaurant.slug}`);
                  }}
                >
                  <Image
                    source={restaurant.coverImage}
                    style={styles.favoriteImage}
                    contentFit="cover"
                    transition={120}
                    cachePolicy="memory-disk"
                  />

                  <View style={styles.favoriteContent}>
                    <View style={styles.favoriteTopRow}>
                      <View style={styles.favoriteCopy}>
                        <Text style={styles.favoriteTitle}>{restaurant.name}</Text>
                        <Text style={styles.favoriteSubtitle} numberOfLines={2}>
                          {restaurant.description}
                        </Text>
                      </View>

                      <Pressable
                        style={styles.favoriteAction}
                        onPress={(event) => {
                          event.stopPropagation();
                          toggleFavorite(restaurant.id);
                        }}
                      >
                        <Ionicons name="heart" size={18} color={colors.rose} />
                      </Pressable>
                    </View>

                    <View style={styles.favoriteMetaRow}>
                      <MetaPill
                        icon="star"
                        iconColor={colors.amber}
                        text={`${formatRating(restaurant.ratingAverage)} (${formatCompactCount(restaurant.ratingCount)})`}
                      />
                      <MetaPill
                        icon="time-outline"
                        iconColor={colors.muted}
                        text={formatEta(restaurant.estimatedDeliveryTimeMinutes)}
                      />
                      <MetaPill
                        icon="bicycle-outline"
                        iconColor={colors.muted}
                        text={formatDeliveryFee(restaurant.deliveryFee)}
                      />
                    </View>

                    <View style={styles.favoriteFooter}>
                      <Text style={styles.favoritePrice}>
                        Starts from {formatCurrency(restaurant.priceStartsFrom)}
                      </Text>
                      <View style={styles.favoriteCta}>
                        <Text style={styles.favoriteCtaText}>Open restaurant</Text>
                        <Ionicons name="arrow-forward" size={14} color={colors.surface} />
                      </View>
                    </View>
                  </View>
                </Pressable>
              ))}
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <FeedbackStateCard
                icon="heart-outline"
                title="No favorites yet"
                subtitle="Tap the heart on any restaurant card and it will show up here."
                primaryActionLabel="Browse restaurants"
                onPrimaryAction={() => {
                  router.push("/(tabs)/browse");
                }}
                tone="warm"
              />
            </View>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Order again</Text>
            <Text style={styles.sectionSubtitle}>
              Delivered restaurants that are easy to jump back into
            </Text>
          </View>

          {reorderEntries.length ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.reorderRow}
            >
              {reorderEntries.map(({ restaurant, order }) => (
                <Pressable
                  key={restaurant.id}
                  style={styles.reorderCard}
                  onPress={() => {
                    router.push(`/restaurant/${restaurant.slug}`);
                  }}
                >
                  <Image
                    source={restaurant.coverImage}
                    style={styles.reorderImage}
                    contentFit="cover"
                    transition={120}
                    cachePolicy="memory-disk"
                  />
                  <View style={styles.reorderCopy}>
                    <Text numberOfLines={1} style={styles.reorderTitle}>
                      {restaurant.name}
                    </Text>
                    <View style={styles.reorderMetaRow}>
                      <MetaPill
                        icon="star"
                        iconColor={colors.amber}
                        text={formatRating(restaurant.ratingAverage)}
                        compact
                      />
                      <MetaPill
                        icon="time-outline"
                        iconColor={colors.muted}
                        text={formatEta(restaurant.estimatedDeliveryTimeMinutes)}
                        compact
                      />
                    </View>
                    <Text style={styles.reorderPrice}>
                      Starts from {formatCurrency(restaurant.priceStartsFrom)}
                    </Text>
                    <Pressable
                      style={styles.reorderCta}
                      onPress={(event) => {
                        event.stopPropagation();
                        handleQuickReorder(order.id);
                      }}
                    >
                      <Ionicons
                        name="refresh-outline"
                        size={14}
                        color={colors.surface}
                      />
                      <Text style={styles.reorderCtaText}>Reorder</Text>
                    </Pressable>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.helperCard}>
              <Ionicons name="receipt-outline" size={18} color={colors.coral} />
              <Text style={styles.helperText}>
                Once delivered orders build up, your quickest repeat picks will show here.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function OverviewCard({
  icon,
  value,
  label,
  caption,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
  label: string;
  caption: string;
}) {
  return (
    <View style={styles.overviewCard}>
      <View style={styles.overviewIconWrap}>
        <Ionicons name={icon} size={18} color={colors.ink} />
      </View>
      <Text style={styles.overviewValue}>{value}</Text>
      <Text style={styles.overviewLabel}>{label}</Text>
      <Text style={styles.overviewCaption}>{caption}</Text>
    </View>
  );
}

function MetaPill({
  icon,
  iconColor,
  text,
  compact = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  text: string;
  compact?: boolean;
}) {
  return (
    <View style={[styles.metaPill, compact && styles.metaPillCompact]}>
      <Ionicons name={icon} size={12} color={iconColor} />
      <Text style={styles.metaPillText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.shell,
  },
  content: {
    paddingBottom: spacing.xxxl,
    gap: spacing.xl,
  },
  hero: {
    overflow: "hidden",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
    backgroundColor: "#FFF0E3",
    borderBottomLeftRadius: radius.hero,
    borderBottomRightRadius: radius.hero,
    gap: spacing.lg,
  },
  heroGlowPrimary: {
    position: "absolute",
    top: -46,
    right: -26,
    width: 164,
    height: 164,
    borderRadius: radius.full,
    backgroundColor: "#FFD894",
  },
  heroGlowSecondary: {
    position: "absolute",
    bottom: -56,
    left: -34,
    width: 150,
    height: 150,
    borderRadius: radius.full,
    backgroundColor: "#FFC0D4",
  },
  headerRow: {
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
  },
  subtitle: {
    ...typography.body,
    color: colors.muted,
  },
  overviewGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  overviewCard: {
    width: "47%",
    minHeight: 132,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    gap: 4,
    ...shadows.soft,
  },
  overviewIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  overviewValue: {
    ...typography.title,
    color: colors.ink,
  },
  overviewLabel: {
    ...typography.label,
    color: colors.ink,
  },
  overviewCaption: {
    ...typography.small,
    color: colors.muted,
  },
  section: {
    gap: spacing.md,
  },
  sectionHeader: {
    paddingHorizontal: spacing.lg,
    gap: 2,
  },
  sectionTitle: {
    ...typography.title,
    color: colors.ink,
  },
  sectionSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  favoritesList: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  favoriteCard: {
    overflow: "hidden",
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  favoriteImage: {
    width: "100%",
    height: 172,
    backgroundColor: colors.surfaceMuted,
  },
  favoriteContent: {
    padding: spacing.md,
    gap: spacing.md,
  },
  favoriteTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  favoriteCopy: {
    flex: 1,
    gap: 4,
  },
  favoriteTitle: {
    ...typography.title,
    color: colors.ink,
  },
  favoriteSubtitle: {
    ...typography.body,
    color: colors.muted,
  },
  favoriteAction: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF1F5",
  },
  favoriteMetaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  metaPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
  },
  metaPillCompact: {
    paddingVertical: 5,
  },
  metaPillText: {
    ...typography.caption,
    color: colors.ink,
  },
  favoriteFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  favoritePrice: {
    ...typography.label,
    color: colors.coral,
    flex: 1,
  },
  favoriteCta: {
    minHeight: 38,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    backgroundColor: colors.ink,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  favoriteCtaText: {
    ...typography.caption,
    color: colors.surface,
  },
  reorderRow: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    paddingRight: spacing.xl,
  },
  reorderCard: {
    width: 220,
    borderRadius: radius.xxl,
    overflow: "hidden",
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  reorderImage: {
    width: "100%",
    height: 126,
    backgroundColor: colors.surfaceMuted,
  },
  reorderCopy: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  reorderTitle: {
    ...typography.label,
    color: colors.ink,
  },
  reorderMetaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  reorderPrice: {
    ...typography.small,
    color: colors.coral,
  },
  reorderCta: {
    alignSelf: "flex-start",
    minHeight: 36,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.ink,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  reorderCtaText: {
    ...typography.caption,
    color: colors.surface,
  },
  emptyCard: {
    marginHorizontal: spacing.lg,
    borderRadius: radius.xxl,
  },
  helperCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: "#FFF1E8",
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  helperText: {
    ...typography.small,
    color: colors.ink,
    flex: 1,
  },
});
