import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { startTransition, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { HomeHeader } from "@/src/components/home/home-header";
import { PromoBannerCard } from "@/src/components/home/promo-banner-card";
import { RestaurantCard } from "@/src/components/home/restaurant-card";
import { SearchBar } from "@/src/components/home/search-bar";
import { LocationSheet } from "@/src/components/location/location-sheet";
import { SectionHeader } from "@/src/components/ui/section-header";
import {
  cuisineHighlights,
  promoBanners,
  restaurants,
} from "@/src/data/customer-home";
import { useCartStore } from "@/src/store/cart-store";
import { useLocationStore } from "@/src/store/location-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";
import type { Restaurant } from "@/src/types/models";

const featuredRestaurants = [...restaurants]
  .filter((restaurant) => restaurant.isFeatured)
  .sort((left, right) => left.featuredPriority - right.featuredPriority);

const fastestRestaurants = [...restaurants].sort(
  (left, right) =>
    left.estimatedDeliveryTimeMinutes - right.estimatedDeliveryTimeMinutes,
);
const offerRestaurants = [...restaurants].filter(
  (restaurant) => restaurant.activeOfferIds.length > 0,
);

export function HomeScreen() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCuisine, setActiveCuisine] = useState("All");
  const [isLocationSheetOpen, setLocationSheetOpen] = useState(false);

  const activeAddress = useLocationStore((state) => state.activeAddress);
  const activeAddressSource = useLocationStore(
    (state) => state.activeAddressSource,
  );
  const cartItemCount = useCartStore((state) =>
    state.items.reduce((total, item) => total + item.quantity, 0),
  );
  const compactAddressText = getProfessionalAddressLine(
    activeAddress.addressLine,
    activeAddress.area,
    activeAddress.label,
  );
  const compactAddressSubtext =
    getCompactDistrict(activeAddress.area) ||
    (activeAddressSource === "current"
      ? "Current location"
      : activeAddress.label);

  const filteredFeaturedRestaurants = filterRestaurants(
    featuredRestaurants,
    "",
    activeCuisine,
  );

  const filteredFastestRestaurants = filterRestaurants(
    fastestRestaurants,
    "",
    activeCuisine,
  );
  const filteredOfferRestaurants = filterRestaurants(
    offerRestaurants,
    "",
    activeCuisine,
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <View style={styles.heroOrbPrimary} />
          <View style={styles.heroOrbSecondary} />
          <HomeHeader
            addressText={compactAddressText}
            addressSubtext={compactAddressSubtext}
            cartItemCount={cartItemCount}
            onPressLocation={() => {
              setLocationSheetOpen(true);
            }}
            onPressCart={() => {
              router.push("/(tabs)/cart");
            }}
            onPressProfile={() => {
              router.push("/(tabs)/profile");
            }}
          />

          <SearchBar
            query={searchQuery}
            onChangeQuery={setSearchQuery}
            placeholder="Search restaurants or dishes"
            showFilterBadge={false}
            onClear={() => {
              setSearchQuery("");
            }}
            onSubmitEditing={() => {
              const trimmedQuery = searchQuery.trim();

              router.push({
                pathname: "/(tabs)/browse",
                params: trimmedQuery ? { query: trimmedQuery } : {},
              });
            }}
          />

          <View style={styles.heroCopy}>
            <Text style={styles.headline}>What are you craving today?</Text>
          </View>

        </View>

        <View style={styles.sectionGroup}>
          <SectionHeader
            title="Today's boosts"
            subtitle="Best offers and deals for you."
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalSection}
          >
            {promoBanners.map((banner) => (
              <PromoBannerCard key={banner.id} banner={banner} />
            ))}
          </ScrollView>
        </View>

        <View style={styles.sectionGroup}>
          <SectionHeader
            title="Browse your vibe"
            subtitle="Quick filters so the screen feels smart, not crowded."
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.cuisineRow}
          >
            {cuisineHighlights.map((cuisine) => {
              const isActive = activeCuisine === cuisine;

              return (
                <Pressable
                  key={cuisine}
                  onPress={() => {
                    startTransition(() => {
                      setActiveCuisine(cuisine);
                    });
                  }}
                  style={[
                    styles.cuisineChip,
                    isActive && styles.cuisineChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.cuisineChipLabel,
                      isActive && styles.cuisineChipLabelActive,
                    ]}
                  >
                    {cuisine}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.sectionGroup}>
          <SectionHeader
            title="Featured restaurants"
            subtitle="Popular picks we think you will love."
          />
          {filteredFeaturedRestaurants.length ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalSection}
            >
              {filteredFeaturedRestaurants.map((restaurant) => (
                <RestaurantCard
                  key={restaurant.id}
                  restaurant={restaurant}
                  variant="featured"
                />
              ))}
            </ScrollView>
          ) : (
            <SectionEmptyState
              icon="star-outline"
              title="No featured restaurants right now"
              subtitle="Featured picks will show up here when available."
            />
          )}
        </View>

        <View style={styles.sectionGroup}>
          <SectionHeader
            title="Deals live"
            subtitle="Restaurants with active offers and discounts."
            icon="pricetag-outline"
          />
          {filteredOfferRestaurants.length ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalSection}
            >
              {filteredOfferRestaurants.map((restaurant) => (
                <RestaurantCard
                  key={restaurant.id}
                  restaurant={restaurant}
                  variant="featured"
                />
              ))}
            </ScrollView>
          ) : (
            <SectionEmptyState
              icon="pricetag-outline"
              title="No live deals at the moment"
              subtitle="Active discounts and offers will appear here."
            />
          )}
        </View>

        <View style={styles.sectionGroup}>
          <SectionHeader
            title="Near restaurants"
            subtitle="Good options around your current location."
          />
          {filteredFastestRestaurants.length ? (
            <View style={styles.listSection}>
              {filteredFastestRestaurants.map((restaurant) => (
                <RestaurantCard
                  key={restaurant.id}
                  restaurant={restaurant}
                  variant="compact"
                />
              ))}
            </View>
          ) : (
            <SectionEmptyState
              icon="location-outline"
              title="No restaurants nearby right now"
              subtitle="Nearby restaurants will appear once they are available."
            />
          )}
        </View>
      </ScrollView>

      <LocationSheet
        visible={isLocationSheetOpen}
        onClose={() => {
          setLocationSheetOpen(false);
        }}
      />
    </SafeAreaView>
  );
}

function SectionEmptyState({
  icon,
  title,
  subtitle,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
}) {
  return (
    <View style={styles.emptyStateCard}>
      <View style={styles.emptyStateIconWrap}>
        <Ionicons name={icon} size={20} color={colors.coral} />
      </View>
      <View style={styles.emptyStateCopy}>
        <Text style={styles.emptyStateTitle}>{title}</Text>
        <Text style={styles.emptyStateSubtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

function filterRestaurants(
  input: Restaurant[],
  query: string,
  cuisine: string,
) {
  const normalizedQuery = query.trim().toLowerCase();

  return input.filter((restaurant) => {
    const matchesCuisine =
      cuisine === "All" || restaurant.cuisines.includes(cuisine);

    if (!normalizedQuery) {
      return matchesCuisine;
    }

    const matchesQuery =
      restaurant.name.toLowerCase().includes(normalizedQuery) ||
      restaurant.cuisines.some((item) =>
        item.toLowerCase().includes(normalizedQuery),
      ) ||
      restaurant.tags.some((item) =>
        item.toLowerCase().includes(normalizedQuery),
      );

    return matchesCuisine && matchesQuery;
  });
}

function getProfessionalAddressLine(
  addressLine: string,
  area: string,
  label: string,
) {
  const cleanAddressSegments = addressLine
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  if (cleanAddressSegments.length >= 2) {
    return cleanAddressSegments.slice(0, 2).join(", ");
  }

  if (cleanAddressSegments.length === 1) {
    return cleanAddressSegments[0];
  }

  const areaSegments = area
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  if (areaSegments.length >= 2) {
    return areaSegments.slice(0, 2).join(", ");
  }

  if (areaSegments.length === 1) {
    return areaSegments[0];
  }

  return label;
}

function getCompactDistrict(value: string) {
  const segments = value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  if (!segments.length) {
    return value;
  }

  const explicitDistrict = segments.find((segment) =>
    segment.toLowerCase().includes("district"),
  );

  if (explicitDistrict) {
    return explicitDistrict;
  }

  const lastSegment = segments[segments.length - 1];

  if (lastSegment.toLowerCase().includes("division") && segments.length > 1) {
    return segments[segments.length - 2];
  }

  return lastSegment;
}
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.shell,
  },
  content: {
    paddingBottom: spacing.xxxl,
  },
  hero: {
    overflow: "hidden",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
    backgroundColor: colors.heroBackground,
    borderBottomLeftRadius: radius.hero,
    borderBottomRightRadius: radius.hero,
    gap: spacing.lg,
  },
  heroOrbPrimary: {
    position: "absolute",
    top: -90,
    right: -20,
    width: 220,
    height: 220,
    borderRadius: 999,
    backgroundColor: colors.heroOrbPrimary,
  },
  heroOrbSecondary: {
    position: "absolute",
    bottom: -80,
    left: -50,
    width: 180,
    height: 180,
    borderRadius: 999,
    backgroundColor: colors.heroOrbSecondary,
  },
  heroCopy: {
    gap: spacing.xs,
  },
  headline: {
    ...typography.display,
    color: colors.ink,
    maxWidth: "92%",
  },
  sectionGroup: {
    marginTop: spacing.xl,
    gap: spacing.md,
  },
  horizontalSection: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    paddingRight: spacing.xl,
  },
  cuisineRow: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
    paddingRight: spacing.xl,
  },
  cuisineChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cuisineChipActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  cuisineChipLabel: {
    ...typography.label,
    color: colors.ink,
  },
  cuisineChipLabelActive: {
    color: colors.surface,
  },
  listSection: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  emptyStateCard: {
    marginHorizontal: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    ...shadows.soft,
  },
  emptyStateIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  emptyStateCopy: {
    flex: 1,
    gap: 2,
  },
  emptyStateTitle: {
    ...typography.label,
    color: colors.ink,
  },
  emptyStateSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
});
