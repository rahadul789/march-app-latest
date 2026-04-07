import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { RestaurantCard } from "@/src/components/home/restaurant-card";
import { SearchBar } from "@/src/components/home/search-bar";
import { cuisineHighlights, restaurants } from "@/src/data/customer-home";
import { useRecentlyViewedStore } from "@/src/store/recently-viewed-store";
import { useSearchStore } from "@/src/store/search-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";

type SortOption = "recommended" | "fastest" | "top_rated" | "lowest_price";

type FilterState = {
  openNow: boolean;
  dealsOnly: boolean;
  featuredOnly: boolean;
  cuisines: string[];
  sort: SortOption;
};

const defaultFilters: FilterState = {
  openNow: false,
  dealsOnly: false,
  featuredOnly: false,
  cuisines: [],
  sort: "recommended",
};

const sortOptions: { id: SortOption; label: string }[] = [
  { id: "recommended", label: "Recommended" },
  { id: "fastest", label: "Fastest" },
  { id: "top_rated", label: "Top rated" },
  { id: "lowest_price", label: "Lowest price" },
];

const filterCuisines = cuisineHighlights.filter((item) => item !== "All");
const trendingSearches = ["Burger", "Biryani", "Healthy bowls", "Coffee"];

function getFilterCount(filters: FilterState) {
  return (
    (filters.openNow ? 1 : 0) +
    (filters.dealsOnly ? 1 : 0) +
    (filters.featuredOnly ? 1 : 0) +
    (filters.sort !== "recommended" ? 1 : 0) +
    filters.cuisines.length
  );
}

export function BrowseScreen() {
  const params = useLocalSearchParams<{ query?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const recentSearches = useSearchStore((state) => state.recentSearches);
  const addRecentSearch = useSearchStore((state) => state.addRecentSearch);
  const removeRecentSearch = useSearchStore((state) => state.removeRecentSearch);
  const clearRecentSearches = useSearchStore((state) => state.clearRecentSearches);
  const recentRestaurantIds = useRecentlyViewedStore(
    (state) => state.recentRestaurantIds,
  );
  const clearRecentlyViewed = useRecentlyViewedStore(
    (state) => state.clearRecentlyViewed,
  );
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<FilterState>(defaultFilters);
  const [draftFilters, setDraftFilters] = useState<FilterState>(defaultFilters);
  const [isFilterVisible, setFilterVisible] = useState(false);
  const [isSearchFocused, setSearchFocused] = useState(false);
  const deferredQuery = useDeferredValue(query);
  const normalizedQuery = deferredQuery.trim().toLowerCase();

  useEffect(() => {
    if (typeof params.query !== "string") {
      return;
    }

    setQuery(params.query);
  }, [params.query]);

  const filteredRestaurants = useMemo(() => {
    const next = restaurants
      .map((restaurant) => {
        let matchLabel: string | undefined;

        if (normalizedQuery) {
          if (restaurant.name.toLowerCase().includes(normalizedQuery)) {
            matchLabel = "Matched in restaurant name";
          } else if (
            restaurant.cuisines.some((item) =>
              item.toLowerCase().includes(normalizedQuery),
            )
          ) {
            matchLabel = "Matched in cuisine";
          } else if (
            restaurant.tags.some((item) =>
              item.toLowerCase().includes(normalizedQuery),
            )
          ) {
            matchLabel = "Matched in tags";
          } else if (
            restaurant.description.toLowerCase().includes(normalizedQuery)
          ) {
            matchLabel = "Matched in description";
          }
        }

        return {
          restaurant,
          matchLabel,
        };
      })
      .filter(({ restaurant, matchLabel }) => {
        const matchesSearch = !normalizedQuery || Boolean(matchLabel);

        const matchesOpen = !filters.openNow || restaurant.isOpen;
        const matchesDeals =
          !filters.dealsOnly || restaurant.activeOfferIds.length > 0;
        const matchesFeatured = !filters.featuredOnly || restaurant.isFeatured;
        const matchesCuisine =
          !filters.cuisines.length ||
          filters.cuisines.some((cuisine) =>
            restaurant.cuisines.includes(cuisine),
          );

        return (
          matchesSearch &&
          matchesOpen &&
          matchesDeals &&
          matchesFeatured &&
          matchesCuisine
        );
      });

    next.sort((left, right) => {
      if (left.restaurant.isOpen !== right.restaurant.isOpen) {
        return left.restaurant.isOpen ? -1 : 1;
      }

      switch (filters.sort) {
        case "fastest":
          return (
            left.restaurant.estimatedDeliveryTimeMinutes -
            right.restaurant.estimatedDeliveryTimeMinutes
          );
        case "top_rated":
          return right.restaurant.ratingAverage - left.restaurant.ratingAverage;
        case "lowest_price":
          return left.restaurant.priceStartsFrom - right.restaurant.priceStartsFrom;
        case "recommended":
        default: {
          const leftScore =
            (left.restaurant.isFeatured ? 100 : 0) +
            (left.restaurant.activeOfferIds.length ? 20 : 0) +
            left.restaurant.ratingAverage * 10 -
            left.restaurant.estimatedDeliveryTimeMinutes * 0.3;
          const rightScore =
            (right.restaurant.isFeatured ? 100 : 0) +
            (right.restaurant.activeOfferIds.length ? 20 : 0) +
            right.restaurant.ratingAverage * 10 -
            right.restaurant.estimatedDeliveryTimeMinutes * 0.3;
          return rightScore - leftScore;
        }
      }
    });

    return next;
  }, [filters, normalizedQuery]);

  const activeFilterPills = useMemo(() => {
    const pills: { id: string; label: string; onRemove: () => void }[] = [];

    if (filters.openNow) {
      pills.push({
        id: "open",
        label: "Open now",
        onRemove: () => setFilters((current) => ({ ...current, openNow: false })),
      });
    }

    if (filters.dealsOnly) {
      pills.push({
        id: "deals",
        label: "Deals live",
        onRemove: () =>
          setFilters((current) => ({ ...current, dealsOnly: false })),
      });
    }

    if (filters.featuredOnly) {
      pills.push({
        id: "featured",
        label: "Featured",
        onRemove: () =>
          setFilters((current) => ({ ...current, featuredOnly: false })),
      });
    }

    if (filters.sort !== "recommended") {
      const sortLabel =
        sortOptions.find((item) => item.id === filters.sort)?.label ?? "Sorted";
      pills.push({
        id: "sort",
        label: sortLabel,
        onRemove: () =>
          setFilters((current) => ({ ...current, sort: "recommended" })),
      });
    }

    filters.cuisines.forEach((cuisine) => {
      pills.push({
        id: `cuisine-${cuisine}`,
        label: cuisine,
        onRemove: () =>
          setFilters((current) => ({
            ...current,
            cuisines: current.cuisines.filter((item) => item !== cuisine),
          })),
      });
    });

    if (pills.length) {
      pills.push({
        id: "clear-all",
        label: "Clear all",
        onRemove: () => {
          setFilters(defaultFilters);
        },
      });
    }

    return pills;
  }, [filters]);

  const recentlyViewedRestaurants = useMemo(
    () =>
      recentRestaurantIds
        .map((restaurantId) =>
          restaurants.find((restaurant) => restaurant.id === restaurantId),
        )
        .filter((restaurant): restaurant is (typeof restaurants)[number] =>
          Boolean(restaurant),
        ),
    [recentRestaurantIds],
  );

  const shouldShowAssist =
    isSearchFocused && !normalizedQuery && !activeFilterPills.length;
  const hasActiveFilters = activeFilterPills.length > 0;
  const draftFilterCount = useMemo(
    () => getFilterCount(draftFilters),
    [draftFilters],
  );

  const applySearchValue = (value: string) => {
    const normalized = value.trim();

    setQuery(normalized);

    if (!normalized) {
      return;
    }

    addRecentSearch(normalized);
    Keyboard.dismiss();
    setSearchFocused(false);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>Browse all restaurants</Text>
      </View>

      <FlatList
        data={filteredRestaurants}
        keyExtractor={(item) => item.restaurant.id}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={7}
        removeClippedSubviews
        onScrollBeginDrag={() => {
          Keyboard.dismiss();
          setSearchFocused(false);
        }}
        stickyHeaderIndices={[0]}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.stickyControls}>
            <SearchBar
              query={query}
              onChangeQuery={setQuery}
              placeholder="Search restaurants or dishes"
              showFilterBadge
              isFilterActive={hasActiveFilters}
              onFocus={() => {
                setSearchFocused(true);
              }}
              onSubmitEditing={() => {
                applySearchValue(query);
              }}
              onClear={() => {
                setQuery("");
              }}
              onPressFilter={() => {
                setSearchFocused(false);
                Keyboard.dismiss();
                setDraftFilters(filters);
                setFilterVisible(true);
              }}
            />

            {shouldShowAssist ? (
              <View style={styles.assistStack}>
                {recentSearches.length ? (
                  <View style={styles.assistSection}>
                    <View style={styles.assistHeader}>
                      <Text style={styles.assistTitle}>Recent searches</Text>
                      <Pressable onPress={clearRecentSearches}>
                        <Text style={styles.assistAction}>Clear</Text>
                      </Pressable>
                    </View>
                    <View style={styles.assistChipWrap}>
                      {recentSearches.map((item) => (
                        <Pressable
                          key={item}
                          style={styles.assistChip}
                          onPress={() => {
                            applySearchValue(item);
                          }}
                        >
                          <Ionicons
                            name="time-outline"
                            size={14}
                            color={colors.muted}
                          />
                          <Text style={styles.assistChipText}>{item}</Text>
                          <Pressable
                            hitSlop={8}
                            onPress={() => {
                              removeRecentSearch(item);
                            }}
                            style={styles.assistChipClose}
                          >
                            <Ionicons
                              name="close"
                              size={14}
                              color={colors.muted}
                            />
                          </Pressable>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ) : null}

                <View style={styles.assistSection}>
                  <View style={styles.assistHeader}>
                    <Text style={styles.assistTitle}>Trending now</Text>
                  </View>
                  <View style={styles.assistChipWrap}>
                    {trendingSearches.map((item) => (
                      <Pressable
                        key={item}
                        style={styles.assistChip}
                        onPress={() => {
                          applySearchValue(item);
                        }}
                      >
                        <Ionicons
                          name="flame-outline"
                          size={14}
                          color={colors.coral}
                        />
                        <Text style={styles.assistChipText}>{item}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                {recentlyViewedRestaurants.length ? (
                  <View style={styles.assistSection}>
                    <View style={styles.assistHeader}>
                      <Text style={styles.assistTitle}>Recently viewed</Text>
                      <Pressable onPress={clearRecentlyViewed}>
                        <Text style={styles.assistAction}>Clear</Text>
                      </Pressable>
                    </View>
                    <View style={styles.recentRestaurantList}>
                      {recentlyViewedRestaurants.map((restaurant) => (
                        <Pressable
                          key={restaurant.id}
                          style={styles.recentRestaurantCard}
                          onPress={() => {
                            Keyboard.dismiss();
                            setSearchFocused(false);
                            router.push(`/restaurant/${restaurant.slug}`);
                          }}
                        >
                          <View style={styles.recentRestaurantCopy}>
                            <Text
                              style={styles.recentRestaurantName}
                              numberOfLines={1}
                            >
                              {restaurant.name}
                            </Text>
                            <Text
                              style={styles.recentRestaurantMeta}
                              numberOfLines={1}
                            >
                              {restaurant.cuisines.join(" / ")}
                            </Text>
                            <View style={styles.recentRestaurantStatRow}>
                              <View style={styles.recentRestaurantStat}>
                                <Ionicons
                                  name="star"
                                  size={12}
                                  color="#FFB347"
                                />
                                <Text style={styles.recentRestaurantStatText}>
                                  {restaurant.ratingAverage.toFixed(1)}
                                </Text>
                              </View>
                              <View style={styles.recentRestaurantStat}>
                                <Ionicons
                                  name="flash-outline"
                                  size={12}
                                  color={colors.muted}
                                />
                                <Text style={styles.recentRestaurantStatText}>
                                  {restaurant.estimatedDeliveryTimeMinutes} min
                                </Text>
                              </View>
                            </View>
                          </View>
                          <Ionicons
                            name="arrow-forward"
                            size={16}
                            color={colors.muted}
                          />
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ) : null}
              </View>
            ) : null}

            {activeFilterPills.length ? (
              <View style={styles.pillWrap}>
                {activeFilterPills.map((pill) => (
                  <Pressable
                    key={pill.id}
                    style={[
                      styles.filterPill,
                      pill.id === "clear-all" ? styles.clearAllPill : null,
                    ]}
                    onPress={pill.onRemove}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        pill.id === "clear-all" ? styles.clearAllPillText : null,
                      ]}
                    >
                      {pill.label}
                    </Text>
                    {pill.id !== "clear-all" ? (
                      <Ionicons
                        name="close"
                        size={14}
                        color={colors.coral}
                      />
                    ) : null}
                  </Pressable>
                ))}
              </View>
            ) : null}

            {!shouldShowAssist && (normalizedQuery || hasActiveFilters) ? (
              <View style={styles.resultsSummary}>
                <View style={styles.resultsSummaryIconWrap}>
                  <Ionicons
                    name={filteredRestaurants.length ? "compass-outline" : "search-outline"}
                    size={15}
                    color={filteredRestaurants.length ? colors.success : colors.coral}
                  />
                </View>
                <Text style={styles.resultsSummaryText}>
                  {normalizedQuery
                    ? `${filteredRestaurants.length} restaurant${filteredRestaurants.length === 1 ? "" : "s"} found for "${query.trim()}"`
                    : `${filteredRestaurants.length} restaurant${filteredRestaurants.length === 1 ? "" : "s"} match your filters`}
                </Text>
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.cardWrap}>
            <RestaurantCard
              restaurant={item.restaurant}
              variant="compact"
              matchLabel={normalizedQuery ? item.matchLabel : undefined}
            />
          </View>
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconWrap}>
              <Ionicons
                name="search-outline"
                size={28}
                color={colors.coral}
              />
            </View>
            <Text style={styles.emptyTitle}>No restaurant matched this search</Text>
            <Text style={styles.emptySubtitle}>
              Try another keyword or clear your filters to see more restaurants.
            </Text>
            <View style={styles.emptyActionRow}>
              <Pressable
                style={styles.resetButton}
                onPress={() => {
                  setQuery("");
                  setFilters(defaultFilters);
                }}
              >
                <Text style={styles.resetButtonText}>Clear all filters</Text>
              </Pressable>
              <Pressable
                style={styles.secondaryEmptyButton}
                onPress={() => {
                  applySearchValue(trendingSearches[0]);
                }}
              >
                <Text style={styles.secondaryEmptyButtonText}>
                  Try {trendingSearches[0]}
                </Text>
              </Pressable>
            </View>
          </View>
        }
      />

      <Modal
        visible={isFilterVisible}
        animationType="slide"
        transparent
        onRequestClose={() => {
          setFilterVisible(false);
        }}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFillObject}
            onPress={() => {
              setFilterVisible(false);
            }}
          />
          <View
            style={[
              styles.sheet,
              {
                paddingBottom: Math.max(insets.bottom, spacing.md),
              },
            ]}
          >
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetEyebrow}>Refine your vibe</Text>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Filters</Text>
              <Pressable
                style={styles.sheetClose}
                onPress={() => {
                  setFilterVisible(false);
                }}
              >
                <Ionicons name="close" size={18} color={colors.ink} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetContent}
            >
              <View style={styles.filterSectionCard}>
                <View style={styles.filterSection}>
                  <Text style={styles.filterSectionTitle}>Quick filters</Text>
                  <View style={styles.filterChipWrap}>
                    <ToggleChip
                      label="Open now"
                      active={draftFilters.openNow}
                      onPress={() => {
                        setDraftFilters((current) => ({
                          ...current,
                          openNow: !current.openNow,
                        }));
                      }}
                    />
                    <ToggleChip
                      label="Deals live"
                      active={draftFilters.dealsOnly}
                      onPress={() => {
                        setDraftFilters((current) => ({
                          ...current,
                          dealsOnly: !current.dealsOnly,
                        }));
                      }}
                    />
                    <ToggleChip
                      label="Featured"
                      active={draftFilters.featuredOnly}
                      onPress={() => {
                        setDraftFilters((current) => ({
                          ...current,
                          featuredOnly: !current.featuredOnly,
                        }));
                      }}
                    />
                  </View>
                </View>
              </View>

              <View style={styles.filterSectionCard}>
                <View style={styles.filterSection}>
                  <Text style={styles.filterSectionTitle}>Cuisine</Text>
                  <View style={styles.filterChipWrap}>
                    {filterCuisines.map((cuisine) => {
                      const isActive = draftFilters.cuisines.includes(cuisine);

                      return (
                        <ToggleChip
                          key={cuisine}
                          label={cuisine}
                          active={isActive}
                          onPress={() => {
                            setDraftFilters((current) => ({
                              ...current,
                              cuisines: isActive
                                ? current.cuisines.filter((item) => item !== cuisine)
                                : [...current.cuisines, cuisine],
                            }));
                          }}
                        />
                      );
                    })}
                  </View>
                </View>
              </View>

              <View style={styles.filterSectionCard}>
                <View style={styles.filterSection}>
                  <Text style={styles.filterSectionTitle}>Sort by</Text>
                  <View style={styles.sortOptionList}>
                    {sortOptions.map((option) => {
                      const isActive = draftFilters.sort === option.id;

                      return (
                        <Pressable
                          key={option.id}
                          style={[
                            styles.sortOptionRow,
                            isActive && styles.sortOptionRowActive,
                          ]}
                          onPress={() => {
                            setDraftFilters((current) => ({
                              ...current,
                              sort: option.id,
                            }));
                          }}
                        >
                          <Text style={styles.sortOptionLabel}>{option.label}</Text>
                          <Ionicons
                            name={
                              isActive
                                ? "radio-button-on"
                                : "radio-button-off-outline"
                            }
                            size={18}
                            color={isActive ? colors.rose : colors.muted}
                          />
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </View>
            </ScrollView>

            <View style={styles.sheetActions}>
              <Pressable
                style={styles.resetSheetButton}
                onPress={() => {
                  setDraftFilters(defaultFilters);
                }}
              >
                <Text style={styles.resetSheetButtonText}>Reset</Text>
              </Pressable>
              <Pressable
                style={styles.applyButton}
                onPress={() => {
                  setFilters(draftFilters);
                  setFilterVisible(false);
                }}
              >
                <Text style={styles.applyButtonText}>
                  {draftFilterCount
                    ? `Apply filters (${draftFilterCount})`
                    : "Apply filters"}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function ToggleChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.toggleChip, active && styles.toggleChipActive]}
    >
      <Text
        style={[styles.toggleChipText, active && styles.toggleChipTextActive]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.shell,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  eyebrow: {
    ...typography.small,
    color: colors.rose,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  content: {
    paddingBottom: spacing.xxxl,
  },
  stickyControls: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    backgroundColor: colors.shell,
    gap: spacing.sm,
  },
  assistStack: {
    gap: spacing.md,
  },
  assistSection: {
    gap: spacing.sm,
  },
  assistHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  assistTitle: {
    ...typography.label,
    color: colors.ink,
  },
  assistAction: {
    ...typography.small,
    color: colors.rose,
  },
  assistChipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  assistChip: {
    minHeight: 38,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  assistChipText: {
    ...typography.small,
    color: colors.ink,
  },
  assistChipClose: {
    width: 20,
    height: 20,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  recentRestaurantList: {
    gap: spacing.xs,
  },
  recentRestaurantCard: {
    minHeight: 56,
    paddingHorizontal: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  recentRestaurantCopy: {
    flex: 1,
    gap: 4,
  },
  recentRestaurantName: {
    ...typography.label,
    color: colors.ink,
  },
  recentRestaurantMeta: {
    ...typography.small,
    color: colors.muted,
  },
  recentRestaurantStatRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  recentRestaurantStat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  recentRestaurantStatText: {
    ...typography.small,
    color: colors.muted,
  },
  pillWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  resultsSummary: {
    minHeight: 42,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  resultsSummaryIconWrap: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  resultsSummaryText: {
    ...typography.small,
    color: colors.ink,
    flex: 1,
  },
  filterPill: {
    minHeight: 34,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
    backgroundColor: "#FFF1E8",
  },
  clearAllPill: {
    backgroundColor: colors.ink,
  },
  filterPillText: {
    ...typography.small,
    color: colors.coral,
  },
  clearAllPillText: {
    color: colors.surface,
  },
  cardWrap: {
    paddingHorizontal: spacing.lg,
  },
  separator: {
    height: spacing.md,
  },
  emptyCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    borderRadius: radius.xxl,
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF1E8",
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
  emptyActionRow: {
    width: "100%",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  resetButton: {
    minHeight: 46,
    width: "100%",
    paddingHorizontal: spacing.lg,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ink,
  },
  resetButtonText: {
    ...typography.label,
    color: colors.surface,
  },
  secondaryEmptyButton: {
    minHeight: 44,
    width: "100%",
    paddingHorizontal: spacing.lg,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  secondaryEmptyButtonText: {
    ...typography.label,
    color: colors.ink,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(18, 24, 35, 0.34)",
  },
  sheet: {
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    backgroundColor: "#FFF8F4",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  sheetHandle: {
    alignSelf: "center",
    width: 56,
    height: 5,
    borderRadius: radius.full,
    backgroundColor: "#FFD6E4",
  },
  sheetEyebrow: {
    ...typography.small,
    color: colors.rose,
    letterSpacing: 1.1,
    textTransform: "uppercase",
    textAlign: "center",
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  sheetTitle: {
    ...typography.display,
    color: colors.ink,
  },
  sheetClose: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFE8F0",
  },
  sheetContent: {
    paddingBottom: spacing.sm,
    gap: spacing.lg,
  },
  filterSectionCard: {
    padding: spacing.md,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  filterSection: {
    gap: spacing.sm,
  },
  filterSectionTitle: {
    ...typography.label,
    color: colors.ink,
  },
  filterChipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  toggleChip: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF6F1",
    borderWidth: 1,
    borderColor: "#F6D8C8",
  },
  toggleChipActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  toggleChipText: {
    ...typography.label,
    color: colors.ink,
  },
  toggleChipTextActive: {
    color: colors.surface,
  },
  sortOptionList: {
    gap: spacing.sm,
  },
  sortOptionRow: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: "#FFF6F1",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  sortOptionRowActive: {
    backgroundColor: "#FFE7F1",
  },
  sortOptionLabel: {
    ...typography.label,
    color: colors.ink,
  },
  sheetActions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  resetSheetButton: {
    flex: 1,
    minHeight: 50,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  resetSheetButtonText: {
    ...typography.label,
    color: colors.ink,
  },
  applyButton: {
    flex: 1.4,
    minHeight: 50,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.rose,
  },
  applyButtonText: {
    ...typography.label,
    color: colors.surface,
  },
});
