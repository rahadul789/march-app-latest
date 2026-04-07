import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { FeedbackStateCard } from "@/src/components/ui/feedback-state-card";
import { restaurantMap } from "@/src/data/customer-home";
import { formatCompactCount, formatRating } from "@/src/lib/format";
import {
  getRestaurantReviews,
  getRestaurantReviewSummary,
  getReviewerInitials,
  getReviewerName,
} from "@/src/lib/reviews";
import { useReviewStore } from "@/src/store/review-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";

export function RestaurantReviewsScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const restaurant = slug ? restaurantMap[slug] : undefined;
  const submittedReviews = useReviewStore((state) => state.reviews);
  const reviews = restaurant
    ? getRestaurantReviews(restaurant.id, submittedReviews)
    : [];
  const reviewSummary = restaurant
    ? getRestaurantReviewSummary(restaurant, submittedReviews)
    : null;

  if (!restaurant) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <View style={styles.center}>
          <FeedbackStateCard
            icon="chatbubble-ellipses-outline"
            title="Reviews not found"
            subtitle="This restaurant review page is not available right now. You can head back and open another restaurant."
            primaryActionLabel="Go back"
            onPrimaryAction={() => {
              router.back();
            }}
            tone="neutral"
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <FlatList
        data={reviews}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            <View style={styles.headerRow}>
              <Pressable style={styles.backButton} onPress={() => router.back()}>
                <Ionicons name="chevron-back" size={20} color={colors.ink} />
              </Pressable>
              <Text style={styles.headerTitle}>All reviews</Text>
              <View style={styles.headerSpacer} />
            </View>

            <View style={styles.summaryCard}>
              <Text style={styles.summaryKicker}>{restaurant.name}</Text>
              <View style={styles.summaryMainRow}>
                <View style={styles.summaryScoreWrap}>
                  <Text style={styles.summaryScore}>
                    {formatRating(reviewSummary?.average ?? restaurant.ratingAverage)}
                  </Text>
                  <View style={styles.summaryStars}>
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Ionicons
                        key={`summary-${index}`}
                        name={
                          index < Math.round(reviewSummary?.average ?? restaurant.ratingAverage)
                            ? "star"
                            : "star-outline"
                        }
                        size={14}
                        color={colors.amber}
                      />
                    ))}
                  </View>
                </View>
                <View style={styles.summaryCountPill}>
                  <Text style={styles.summaryCountText}>
                    {formatCompactCount(reviewSummary?.count ?? restaurant.ratingCount)} ratings
                  </Text>
                </View>
              </View>
              <Text style={styles.summaryText}>
                Honest feedback from recent completed orders.
              </Text>
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const reviewerName = getReviewerName(item.userId);

          return (
            <View style={styles.reviewCard}>
              <View style={styles.reviewCardTopRow}>
                <View style={styles.reviewIdentityRow}>
                  <View style={styles.reviewAvatar}>
                    <Text style={styles.reviewAvatarText}>
                      {getReviewerInitials(reviewerName)}
                    </Text>
                  </View>
                  <View style={styles.reviewIdentityCopy}>
                    <View style={styles.reviewNameRow}>
                      <Text style={styles.reviewName}>{reviewerName}</Text>
                      <View style={styles.reviewVerifiedBadge}>
                        <Ionicons
                          name="checkmark-circle"
                          size={12}
                          color={colors.coral}
                        />
                        <Text style={styles.reviewVerifiedText}>
                          Verified order
                        </Text>
                      </View>
                    </View>
                    <View style={styles.reviewMetaRow}>
                      <View style={styles.reviewStars}>
                        {Array.from({ length: 5 }).map((_, index) => (
                          <Ionicons
                            key={`${item.id}-${index}`}
                            name={index < item.score ? "star" : "star-outline"}
                            size={13}
                            color={colors.amber}
                          />
                        ))}
                      </View>
                      <Text style={styles.reviewDate}>
                        {new Date(item.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
              <Text style={styles.reviewText}>
                {item.reviewText || "Rated without a written note."}
              </Text>
            </View>
          );
        }}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Ionicons
              name="chatbubble-ellipses-outline"
              size={22}
              color={colors.muted}
            />
            <Text style={styles.emptyTitle}>No reviews yet</Text>
            <Text style={styles.emptySubtitle}>
              First few orders will help shape the vibe here.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.shell },
  listContent: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxxl },
  center: { flex: 1, justifyContent: "center", paddingHorizontal: spacing.lg },
  headerWrap: { gap: spacing.lg, paddingBottom: spacing.lg },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  backButton: { width: 42, height: 42, borderRadius: radius.full, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface, ...shadows.soft },
  headerTitle: { ...typography.title, color: colors.ink },
  headerSpacer: { width: 42, height: 42 },
  summaryCard: { padding: spacing.lg, borderRadius: radius.xxl, backgroundColor: "#FFF1E7", gap: spacing.sm },
  summaryKicker: { ...typography.caption, color: colors.coral, textTransform: "uppercase", letterSpacing: 0.8 },
  summaryMainRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md },
  summaryScoreWrap: { gap: 4 },
  summaryScore: { fontSize: 30, lineHeight: 34, fontWeight: "800", color: colors.ink },
  summaryStars: { flexDirection: "row", gap: 2 },
  summaryCountPill: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.full, backgroundColor: colors.surface, ...shadows.soft },
  summaryCountText: { ...typography.small, color: colors.ink },
  summaryText: { ...typography.body, color: colors.muted },
  reviewCard: { padding: spacing.md, borderRadius: radius.xl, backgroundColor: colors.surface, gap: spacing.sm, ...shadows.soft },
  reviewCardTopRow: { flexDirection: "row", alignItems: "flex-start" },
  reviewIdentityRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, flex: 1 },
  reviewAvatar: { width: 42, height: 42, borderRadius: radius.full, alignItems: "center", justifyContent: "center", backgroundColor: "#FFE0D1" },
  reviewAvatarText: { ...typography.label, color: colors.coral },
  reviewIdentityCopy: { flex: 1, gap: 6 },
  reviewNameRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.xs },
  reviewName: { ...typography.label, color: colors.ink },
  reviewVerifiedBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 5, borderRadius: radius.full, backgroundColor: "#FFF1E8" },
  reviewVerifiedText: { ...typography.caption, color: colors.coral },
  reviewMetaRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  reviewStars: { flexDirection: "row", gap: 2 },
  reviewDate: { ...typography.small, color: colors.muted },
  reviewText: { ...typography.body, color: colors.ink },
  separator: { height: spacing.sm },
  emptyCard: { paddingHorizontal: spacing.lg, paddingVertical: spacing.xl, borderRadius: radius.xl, alignItems: "center", gap: spacing.sm, backgroundColor: colors.surface, ...shadows.soft },
  emptyTitle: { ...typography.label, color: colors.ink },
  emptySubtitle: { ...typography.body, color: colors.muted, textAlign: "center" },
});
