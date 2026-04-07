import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { FeedbackStateCard } from "@/src/components/ui/feedback-state-card";
import { formatDateTimeAmPm } from "@/src/lib/format";
import { useOrderStore } from "@/src/store/order-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";
import type { OrderIssueCategory } from "@/src/types/models";

const issueCategories: {
  id: OrderIssueCategory;
  label: string;
  hint: string;
  icon: keyof typeof Ionicons.glyphMap;
  tint: string;
}[] = [
  {
    id: "late_delivery",
    label: "Late delivery",
    hint: "The order is delayed more than expected",
    icon: "time-outline",
    tint: "#FFF2E0",
  },
  {
    id: "wrong_or_missing_item",
    label: "Wrong or missing item",
    hint: "Something in the bag is missing or incorrect",
    icon: "restaurant-outline",
    tint: "#FFE9F1",
  },
  {
    id: "delivery_problem",
    label: "Delivery problem",
    hint: "Rider, drop-off, or address issue",
    icon: "bicycle-outline",
    tint: "#EAF2FF",
  },
  {
    id: "payment_or_refund",
    label: "Payment or refund",
    hint: "Charge, refund, or voucher-related issue",
    icon: "wallet-outline",
    tint: "#EAFBF4",
  },
  {
    id: "restaurant_cancellation",
    label: "Restaurant cancellation",
    hint: "The restaurant cancelled and you need help",
    icon: "storefront-outline",
    tint: "#FFF1E8",
  },
  {
    id: "other",
    label: "Other",
    hint: "Something else happened with this order",
    icon: "alert-circle-outline",
    tint: "#F3F3F3",
  },
];

export function ReportOrderIssueScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orders = useOrderStore((state) => state.orders);
  const reportOrderIssue = useOrderStore((state) => state.reportOrderIssue);

  const order = orders.find((item) => item.id === id);
  const [selectedCategory, setSelectedCategory] = useState<OrderIssueCategory>(
    order?.reportedIssue?.category ?? "delivery_problem",
  );
  const [details, setDetails] = useState(order?.reportedIssue?.details ?? "");

  const selectedCategoryMeta = useMemo(
    () => issueCategories.find((item) => item.id === selectedCategory),
    [selectedCategory],
  );

  if (!order) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <View style={styles.emptyState}>
          <FeedbackStateCard
            icon="alert-circle-outline"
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

  async function handleSubmit() {
    reportOrderIssue(currentOrder.id, {
      category: selectedCategory,
      details,
    });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.replace({
      pathname: "/orders/[id]",
      params: { id: currentOrder.id },
    });
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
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
            <Text style={styles.kicker}>Support</Text>
            <Text style={styles.title}>Report an issue</Text>
            <Text style={styles.subtitle}>
              Tell us what happened with this order and we will keep it attached
              to your order details.
            </Text>
          </View>
        </View>

        <View style={styles.orderCard}>
          <View style={styles.orderBadge}>
            <Ionicons name="receipt-outline" size={14} color={colors.coral} />
            <Text style={styles.orderBadgeText}>Order linked</Text>
          </View>
          <Text style={styles.orderTitle}>{currentOrder.restaurantName}</Text>
          <Text style={styles.orderMeta}>
            {formatDateTimeAmPm(currentOrder.placedAt)} - {currentOrder.items.length} item
            {currentOrder.items.length > 1 ? "s" : ""}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Choose the issue</Text>
          <View style={styles.issueGrid}>
            {issueCategories.map((category) => {
              const isSelected = selectedCategory === category.id;

              return (
                <Pressable
                  key={category.id}
                  style={[
                    styles.issueOption,
                    { backgroundColor: category.tint },
                    isSelected && styles.issueOptionSelected,
                  ]}
                  onPress={() => {
                    setSelectedCategory(category.id);
                  }}
                >
                  <View style={styles.issueOptionTopRow}>
                    <View style={styles.issueIconWrap}>
                      <Ionicons
                        name={category.icon}
                        size={16}
                        color={colors.ink}
                      />
                    </View>
                    {isSelected ? (
                      <Ionicons
                        name="checkmark-circle"
                        size={18}
                        color={colors.success}
                      />
                    ) : null}
                  </View>
                  <Text style={styles.issueLabel}>{category.label}</Text>
                  <Text style={styles.issueHint}>{category.hint}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Add a short note</Text>
          <Text style={styles.sectionSubtitle}>
            Optional, but details help support review the issue faster.
          </Text>
          <View style={styles.noteCard}>
            <View style={styles.noteHeader}>
              <View style={styles.notePill}>
                <Ionicons
                  name={selectedCategoryMeta?.icon ?? "alert-circle-outline"}
                  size={14}
                  color={colors.coral}
                />
                <Text style={styles.notePillText}>
                  {selectedCategoryMeta?.label ?? "Issue"}
                </Text>
              </View>
              <Text style={styles.noteCount}>{details.trim().length}/220</Text>
            </View>
            <TextInput
              value={details}
              onChangeText={setDetails}
              placeholder="Write a short note about what happened..."
              placeholderTextColor={colors.muted}
              multiline
              maxLength={220}
              numberOfLines={5}
              textAlignVertical="top"
              style={styles.noteInput}
            />
          </View>
        </View>

        <View style={styles.helpCard}>
          <Ionicons
            name="chatbubble-ellipses-outline"
            size={18}
            color={colors.coral}
          />
          <View style={styles.helpCopy}>
            <Text style={styles.helpTitle}>Need faster help?</Text>
            <Text style={styles.helpSubtitle}>
              You can also open live chat from the help center for delivery or
              payment questions.
            </Text>
          </View>
        </View>

        <Pressable style={styles.submitButton} onPress={() => void handleSubmit()}>
          <Ionicons name="checkmark-circle-outline" size={18} color={colors.surface} />
          <Text style={styles.submitButtonText}>Submit report</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.shell,
  },
  content: {
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    flexDirection: "row",
    alignItems: "flex-start",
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
  orderCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    gap: spacing.xs,
    ...shadows.soft,
  },
  orderBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: "#FFF1E8",
  },
  orderBadgeText: {
    ...typography.caption,
    color: colors.coral,
  },
  orderTitle: {
    ...typography.title,
    color: colors.ink,
  },
  orderMeta: {
    ...typography.small,
    color: colors.muted,
  },
  section: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.title,
    color: colors.ink,
  },
  sectionSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  issueGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  issueOption: {
    width: "48%",
    minHeight: 128,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: "transparent",
    gap: spacing.xs,
  },
  issueOptionSelected: {
    borderColor: "#BFE4CF",
    shadowColor: "rgba(79, 180, 118, 0.18)",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 18,
    elevation: 6,
  },
  issueOptionTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  issueIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.7)",
  },
  issueLabel: {
    ...typography.label,
    color: colors.ink,
  },
  issueHint: {
    ...typography.small,
    color: colors.muted,
  },
  noteCard: {
    padding: spacing.md,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    gap: spacing.sm,
    ...shadows.soft,
  },
  noteHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  notePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: "#FFF1E8",
  },
  notePillText: {
    ...typography.caption,
    color: colors.coral,
  },
  noteCount: {
    ...typography.caption,
    color: colors.muted,
  },
  noteInput: {
    minHeight: 120,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    ...typography.body,
    color: colors.ink,
  },
  helpCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: "#FFF7EC",
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  helpCopy: {
    flex: 1,
    gap: 2,
  },
  helpTitle: {
    ...typography.label,
    color: colors.ink,
  },
  helpSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  submitButton: {
    marginHorizontal: spacing.lg,
    minHeight: 54,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: spacing.xs,
    backgroundColor: colors.ink,
  },
  submitButtonText: {
    ...typography.label,
    color: colors.surface,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
});
