import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { restaurantOfferMap } from "@/src/data/customer-home";
import {
  formatCompactCount,
  formatCurrency,
  formatDeliveryFee,
  formatEta,
  formatRating,
} from "@/src/lib/format";
import { useFavoritesStore } from "@/src/store/favorites-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";
import type { Restaurant } from "@/src/types/models";

type RestaurantCardProps = {
  restaurant: Restaurant;
  variant: "featured" | "compact";
  matchLabel?: string;
};

export const RestaurantCard = memo(function RestaurantCard({
  restaurant,
  variant,
  matchLabel,
}: RestaurantCardProps) {
  const router = useRouter();
  const isFavorite = useFavoritesStore((state) =>
    state.favoriteRestaurantIds.includes(restaurant.id),
  );
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite);

  const activeOffer = restaurant.activeOfferIds[0]
    ? restaurantOfferMap[restaurant.activeOfferIds[0]]
    : undefined;

  const compact = variant === "compact";

  return (
    <Pressable
      style={[
        styles.card,
        compact ? styles.compactCard : styles.featuredCard,
        !restaurant.isOpen && styles.closedCard,
      ]}
      onPress={() => {
        router.push({
          pathname: "/restaurant/[slug]",
          params: {
            slug: restaurant.slug,
          },
        });
      }}
    >
      <View
        style={[
          styles.imageWrap,
          compact ? styles.compactImageWrap : styles.featuredImageWrap,
        ]}
      >
        <Image
          source={restaurant.coverImage}
          style={styles.image}
          contentFit="cover"
          transition={180}
          cachePolicy="memory-disk"
        />
        <View
          style={[
            styles.imageOverlay,
            !restaurant.isOpen && styles.closedImageOverlay,
          ]}
        />

        {!restaurant.isOpen ? (
          <View style={styles.closedOverlayContent}>
            <View style={styles.closedOverlayBadge}>
              <Ionicons name="time-outline" size={15} color={colors.surface} />
              <Text style={styles.closedOverlayText}>
                Temporarily unavailable
              </Text>
            </View>
          </View>
        ) : null}

        <View style={styles.topRow}>
          <View
            style={[
              styles.statusPill,
              !restaurant.isOpen && styles.statusPillClosed,
            ]}
          >
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: restaurant.isOpen
                    ? colors.mint
                    : colors.surface,
                },
              ]}
            />
            <Text
              style={[
                styles.statusText,
                !restaurant.isOpen && styles.statusTextClosed,
              ]}
            >
              {restaurant.isOpen ? "Open now" : "Closed now"}
            </Text>
          </View>

          <Pressable
            onPress={(event) => {
              event.stopPropagation();
              toggleFavorite(restaurant.id);
            }}
            style={styles.favoriteButton}
          >
            <Ionicons
              name={isFavorite ? "heart" : "heart-outline"}
              size={18}
              color={isFavorite ? colors.rose : colors.ink}
            />
          </Pressable>
        </View>

        {activeOffer ? (
          <View style={styles.offerBadge}>
            <Text style={styles.offerBadgeText}>{activeOffer.title}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.content}>
        <View style={styles.titleRow}>
          <View style={styles.titleBlock}>
            <Text
              numberOfLines={1}
              style={[styles.title, !restaurant.isOpen && styles.titleClosed]}
            >
              {restaurant.name}
            </Text>
            <Text
              numberOfLines={compact ? 1 : 2}
              style={[
                styles.description,
                !restaurant.isOpen && styles.descriptionClosed,
              ]}
            >
              {restaurant.description}
            </Text>
          </View>
          {restaurant.isFeatured ? (
            <View style={styles.priorityBadge}>
              <Text style={styles.priorityText}>
                #{restaurant.featuredPriority}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.metricsRow}>
          <Metric icon="star" value={formatRating(restaurant.ratingAverage)} />
          <Metric
            icon="people-outline"
            value={`${formatCompactCount(restaurant.ratingCount)} ratings`}
          />
          <Metric
            icon="time-outline"
            value={formatEta(restaurant.estimatedDeliveryTimeMinutes)}
          />
        </View>

        <View style={styles.priceRow}>
          <InfoTag
            label={`Starts from ${formatCurrency(restaurant.priceStartsFrom)}`}
          />
          <InfoTag label={formatDeliveryFee(restaurant.deliveryFee)} muted />
        </View>

        {matchLabel ? (
          <View style={styles.matchBadge}>
            <Ionicons name="sparkles-outline" size={13} color={colors.success} />
            <Text style={styles.matchBadgeText}>{matchLabel}</Text>
          </View>
        ) : null}

        {!restaurant.isOpen ? <View style={styles.closedContentVeil} /> : null}
      </View>
    </Pressable>
  );
});

type MetricProps = {
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
};

function Metric({ icon, value }: MetricProps) {
  return (
    <View style={styles.metric}>
      <Ionicons name={icon} size={14} color={colors.muted} />
      <Text style={styles.metricText}>{value}</Text>
    </View>
  );
}

type InfoTagProps = {
  label: string;
  muted?: boolean;
};

function InfoTag({ label, muted = false }: InfoTagProps) {
  return (
    <View style={[styles.infoTag, muted && styles.infoTagMuted]}>
      <Text style={[styles.infoTagText, muted && styles.infoTagTextMuted]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: "hidden",
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  featuredCard: {
    width: 306,
  },
  compactCard: {
    width: "100%",
  },
  closedCard: {
    backgroundColor: "#FFF9F5",
  },
  imageWrap: {
    position: "relative",
    backgroundColor: colors.surfaceMuted,
  },
  featuredImageWrap: {
    height: 170,
  },
  compactImageWrap: {
    height: 154,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(31, 36, 48, 0.18)",
  },
  closedImageOverlay: {
    backgroundColor: "rgba(20, 24, 35, 0.68)",
  },
  closedOverlayContent: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  closedOverlayBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radius.full,
    backgroundColor: "rgba(20, 24, 35, 0.72)",
  },
  closedOverlayText: {
    ...typography.small,
    color: colors.surface,
    letterSpacing: 0.2,
  },
  topRow: {
    position: "absolute",
    top: spacing.sm,
    left: spacing.sm,
    right: spacing.sm,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,0.92)",
  },
  statusPillClosed: {
    backgroundColor: colors.warning,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
  },
  statusText: {
    ...typography.caption,
    color: colors.ink,
  },
  statusTextClosed: {
    color: colors.surface,
  },
  favoriteButton: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.92)",
  },
  offerBadge: {
    position: "absolute",
    left: spacing.sm,
    bottom: spacing.sm,
    maxWidth: "76%",
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    backgroundColor: colors.ink,
  },
  offerBadgeText: {
    ...typography.small,
    color: colors.surface,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.sm,
    position: "relative",
  },
  titleRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  titleBlock: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 18,
    lineHeight: 23,
    fontWeight: "800",
    color: colors.ink,
  },
  titleClosed: {
    color: "#6D5747",
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
    color: colors.muted,
  },
  descriptionClosed: {
    color: "#8E7B6C",
  },
  priorityBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
  },
  priorityText: {
    ...typography.caption,
    color: colors.ink,
  },
  metricsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  metric: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  metricText: {
    ...typography.small,
    color: colors.muted,
  },
  priceRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  infoTag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: "#FFF1E5",
  },
  infoTagMuted: {
    backgroundColor: colors.surfaceMuted,
  },
  infoTagText: {
    ...typography.small,
    color: colors.coral,
  },
  infoTagTextMuted: {
    color: colors.ink,
  },
  matchBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: "#EEF8F2",
  },
  matchBadgeText: {
    ...typography.caption,
    color: colors.success,
  },
  closedContentVeil: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255, 249, 245, 0.38)",
  },
});
