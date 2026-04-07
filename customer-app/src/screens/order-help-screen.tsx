import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { isOrderActive } from "@/src/lib/orders";
import { useOrderStore } from "@/src/store/order-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";

const issueCards = [
  {
    id: "delay",
    icon: "time-outline" as const,
    tint: "#FFF0D8",
    title: "Running late",
    body:
      "Check the latest order status first. If the progress has not changed for a while, open the order and contact support with the order ID.",
  },
  {
    id: "missing",
    icon: "restaurant-outline" as const,
    tint: "#FFE7EE",
    title: "Wrong or missing item",
    body:
      "Keep the item names ready and take a quick photo if you can. This helps support review the issue faster.",
  },
  {
    id: "dropoff",
    icon: "navigate-outline" as const,
    tint: "#E9F1FF",
    title: "Drop-off issue",
    body:
      "Make sure your phone is reachable and share a landmark or gate note in the address details if the place is hard to find.",
  },
  {
    id: "refund",
    icon: "wallet-outline" as const,
    tint: "#EAFBF4",
    title: "Cancellation and refund",
    body:
      "If an order is cancelled before handoff, bKash refunds usually return to the same wallet. COD orders were not charged yet, so there is nothing extra to refund.",
  },
];

const supportChecklist = [
  "Your order ID or restaurant name",
  "A one-line summary of the issue",
  "Photo or screenshot if an item is wrong or missing",
  "Any delivery landmark that helps the rider find you",
];

export function OrderHelpScreen() {
  const orders = useOrderStore((state) => state.orders);
  const activeOrder = orders.find((item) => isOrderActive(item.status));
  const latestOrder =
    activeOrder ??
    [...orders].sort(
      (left, right) =>
        new Date(right.placedAt).getTime() - new Date(left.placedAt).getTime(),
    )[0];

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.hero}>
          <View style={styles.heroGlowPrimary} />
          <View style={styles.heroGlowSecondary} />

          <View style={styles.heroTopRow}>
            <Pressable
              style={styles.backButton}
              onPress={() => {
                router.back();
              }}
            >
              <Ionicons name="chevron-back" size={20} color={colors.ink} />
            </Pressable>
            <View style={styles.heroBadge}>
              <Ionicons name="receipt-outline" size={14} color={colors.coral} />
              <Text style={styles.heroBadgeText}>Order Help</Text>
            </View>
          </View>

          <Text style={styles.title}>Order help that keeps things simple</Text>
          <Text style={styles.subtitle}>
            Delays, missing items, rider issues, and refunds all start from the
            same clean path.
          </Text>

          <Pressable
            style={styles.primaryAction}
            onPress={() => {
              if (latestOrder) {
                router.push(`/orders/${latestOrder.id}`);
                return;
              }

              router.push("/(tabs)/orders");
            }}
          >
            <View style={styles.primaryActionIcon}>
              <Ionicons name="open-outline" size={18} color={colors.surface} />
            </View>
            <View style={styles.primaryActionCopy}>
              <Text style={styles.primaryActionTitle}>
                {latestOrder ? "Open your order details" : "Open your orders"}
              </Text>
              <Text style={styles.primaryActionSubtitle}>
                {latestOrder
                  ? "Start support from the related order for faster help"
                  : "Check your latest status and order history"}
              </Text>
            </View>
            <Ionicons
              name="arrow-forward"
              size={18}
              color={colors.surface}
            />
          </Pressable>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Common order issues"
            subtitle="The most useful guidance people usually need first"
          />

          <View style={styles.issueStack}>
            {issueCards.map((item) => (
              <View key={item.id} style={styles.issueCard}>
                <View
                  style={[styles.issueIconWrap, { backgroundColor: item.tint }]}
                >
                  <Ionicons name={item.icon} size={18} color={colors.ink} />
                </View>
                <View style={styles.issueCopy}>
                  <Text style={styles.issueTitle}>{item.title}</Text>
                  <Text style={styles.issueBody}>{item.body}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Keep these ready"
            subtitle="Small details make support much faster"
          />

          <View style={styles.tipCard}>
            {supportChecklist.map((item) => (
              <View key={item} style={styles.tipRow}>
                <View style={styles.tipDot} />
                <Text style={styles.tipText}>{item}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.sectionSubtitle}>{subtitle}</Text>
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
    paddingBottom: spacing.xl,
    backgroundColor: "#FFF0E3",
    borderBottomLeftRadius: radius.hero,
    borderBottomRightRadius: radius.hero,
    gap: spacing.md,
  },
  heroGlowPrimary: {
    position: "absolute",
    top: -50,
    right: -20,
    width: 170,
    height: 170,
    borderRadius: radius.full,
    backgroundColor: "#FFD894",
  },
  heroGlowSecondary: {
    position: "absolute",
    bottom: -64,
    left: -44,
    width: 150,
    height: 150,
    borderRadius: radius.full,
    backgroundColor: "#FFC3D6",
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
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
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,0.92)",
  },
  heroBadgeText: {
    ...typography.caption,
    color: colors.coral,
  },
  title: {
    ...typography.display,
    color: colors.ink,
    maxWidth: "92%",
  },
  subtitle: {
    ...typography.body,
    color: colors.muted,
    maxWidth: "94%",
  },
  primaryAction: {
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.ink,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    ...shadows.card,
  },
  primaryActionIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  primaryActionCopy: {
    flex: 1,
    gap: 2,
  },
  primaryActionTitle: {
    ...typography.label,
    color: colors.surface,
  },
  primaryActionSubtitle: {
    ...typography.small,
    color: "rgba(255,255,255,0.78)",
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
  issueStack: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  issueCard: {
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    ...shadows.soft,
  },
  issueIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  issueCopy: {
    flex: 1,
    gap: 4,
  },
  issueTitle: {
    ...typography.label,
    color: colors.ink,
  },
  issueBody: {
    ...typography.body,
    color: colors.muted,
  },
  tipCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    gap: spacing.sm,
    ...shadows.soft,
  },
  tipRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  tipDot: {
    width: 8,
    height: 8,
    marginTop: 5,
    borderRadius: radius.full,
    backgroundColor: colors.coral,
  },
  tipText: {
    ...typography.body,
    color: colors.muted,
    flex: 1,
  },
});
