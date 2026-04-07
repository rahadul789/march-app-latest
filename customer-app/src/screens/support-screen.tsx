import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useOrderStore } from "@/src/store/order-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";
import { isOrderActive } from "@/src/lib/orders";

const faqItems = [
  {
    id: "refund",
    question: "How do refunds work for cancelled orders?",
    answer:
      "If an order gets cancelled before handoff, bKash refunds usually return to the same wallet after processing. For COD orders, nothing was charged yet, so there is no extra refund step.",
  },
  {
    id: "late",
    question: "What if my order is running late?",
    answer:
      "Open the order details first and check the latest status. If the rider is delayed for too long, you can contact support from the help center or the order page.",
  },
  {
    id: "wrong-item",
    question: "I received a wrong or missing item",
    answer:
      "Take a quick photo if possible and contact support with the order number. This helps us review the issue faster and arrange a better resolution.",
  },
  {
    id: "voucher",
    question: "Why did my voucher not apply?",
    answer:
      "Most vouchers need a minimum order amount and only one voucher can be used at a time. Some deals also work only for selected restaurants or payment methods.",
  },
];

const quickSupportActions = [
  {
    id: "chat",
    title: "Live chat",
    subtitle: "Fastest for delivery and payment questions",
    icon: "chatbubble-ellipses-outline" as const,
    tint: "#FFE9F1",
  },
  {
    id: "email",
    title: "Email support",
    subtitle: "Send order details if you need a written trail",
    icon: "mail-outline" as const,
    tint: "#EAF2FF",
  },
];

export function SupportScreen() {
  const [expandedFaqId, setExpandedFaqId] = useState(faqItems[0]?.id ?? "");
  const orders = useOrderStore((state) => state.orders);
  const activeOrder = orders.find((item) => isOrderActive(item.status));
  const latestDeliveredOrder = [...orders]
    .filter((item) => item.status === "delivered")
    .sort(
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
              <Ionicons name="sparkles-outline" size={14} color={colors.coral} />
              <Text style={styles.heroBadgeText}>Support</Text>
            </View>
          </View>

          <Text style={styles.title}>Help that feels quick, clear, and human</Text>
          <Text style={styles.subtitle}>
            Delivery issues, payment questions, refunds, and order help all stay in one calmer place.
          </Text>

          <View style={styles.overviewGrid}>
            <OverviewCard
              icon="time-outline"
              value="3 min"
              label="Average reply"
              caption="During support hours"
            />
            <OverviewCard
              icon="chatbubble-ellipses-outline"
              value="2"
              label="Quick actions"
              caption="Chat or email"
            />
            <OverviewCard
              icon="receipt-outline"
              value={activeOrder ? "1" : "0"}
              label="Active help"
              caption={activeOrder ? "Order in progress" : "No live issue"}
            />
            <OverviewCard
              icon="help-circle-outline"
              value={`${faqItems.length}`}
              label="FAQs"
              caption="Popular help topics"
            />
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Need help right now?"
            subtitle="Start with the quickest route for your issue"
          />

          <View style={styles.quickGrid}>
            {quickSupportActions.map((action) => (
              <Pressable
                key={action.id}
                style={styles.quickCard}
                onPress={() => {
                  if (action.id === "chat") {
                    router.push("/support-chat");
                    return;
                  }

                  if (action.id === "email") {
                    const subject = encodeURIComponent("Support request from customer app");
                    const body = encodeURIComponent(
                      "Hi support team,\n\nI need help with my order / payment / delivery issue.\n\nOrder details:\n\nIssue summary:\n",
                    );

                    void Linking.openURL(
                      `mailto:support@omt.app?subject=${subject}&body=${body}`,
                    );
                  }
                }}
              >
                <View
                  style={[
                    styles.quickIconWrap,
                    { backgroundColor: action.tint },
                  ]}
                >
                  <Ionicons name={action.icon} size={18} color={colors.ink} />
                </View>
                <View style={styles.quickCopy}>
                  <Text style={styles.quickTitle}>{action.title}</Text>
                  <Text style={styles.quickSubtitle}>{action.subtitle}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
            ))}
          </View>
        </View>

        {activeOrder ? (
          <View style={styles.section}>
            <SectionHeader
              title="Active order support"
              subtitle="Fastest path when something is happening right now"
            />

            <Pressable
              style={styles.orderCard}
              onPress={() => {
                router.push(`/orders/${activeOrder.id}`);
              }}
            >
              <View style={styles.orderIconWrap}>
                <Ionicons name="bicycle-outline" size={18} color={colors.surface} />
              </View>
              <View style={styles.orderCopy}>
                <Text style={styles.orderTitle}>{activeOrder.restaurantName}</Text>
                <Text style={styles.orderSubtitle}>
                  Status: {formatStatusLabel(activeOrder.status)}
                </Text>
              </View>
              <View style={styles.orderCta}>
                <Text style={styles.orderCtaText}>Open</Text>
                <Ionicons name="arrow-forward" size={14} color={colors.surface} />
              </View>
            </Pressable>
          </View>
        ) : latestDeliveredOrder ? (
          <View style={styles.section}>
            <SectionHeader
              title="Need help with a past order?"
              subtitle="Start from your latest delivered order"
            />

            <Pressable
              style={styles.orderCard}
              onPress={() => {
                router.push(`/orders/${latestDeliveredOrder.id}`);
              }}
            >
              <View
                style={[
                  styles.orderIconWrap,
                  { backgroundColor: colors.sky },
                ]}
              >
                <Ionicons name="receipt-outline" size={18} color={colors.surface} />
              </View>
              <View style={styles.orderCopy}>
                <Text style={styles.orderTitle}>{latestDeliveredOrder.restaurantName}</Text>
                <Text style={styles.orderSubtitle}>
                  Open the order to review items or report an issue
                </Text>
              </View>
              <View style={styles.orderCta}>
                <Text style={styles.orderCtaText}>Open</Text>
                <Ionicons name="arrow-forward" size={14} color={colors.surface} />
              </View>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.section}>
          <SectionHeader
            title="Popular help topics"
            subtitle="Answers people usually look for first"
          />

          <View style={styles.topicStack}>
            <SupportTopicCard
              icon="receipt-outline"
              title="Order help"
              subtitle="Delays, missing items, tracking, and refund basics"
              onPress={() => {
                router.push("/order-help");
              }}
            />
            <SupportTopicCard
              icon="wallet-outline"
              title="Payment & refunds"
              subtitle="bKash, COD, failed charge, and refund timing"
              onPress={() => {
                router.push("/payment-refunds");
              }}
            />
            <SupportTopicCard
              icon="pricetag-outline"
              title="Offers & vouchers"
              subtitle="Why a deal applied or why it did not"
              onPress={() => {
                router.push("/voucher-help");
              }}
            />
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Frequently asked"
            subtitle="Quick explanations before you need to contact us"
          />

          <View style={styles.faqStack}>
            {faqItems.map((item) => {
              const isExpanded = expandedFaqId === item.id;

              return (
                <Pressable
                  key={item.id}
                  style={styles.faqCard}
                  onPress={() => {
                    setExpandedFaqId(isExpanded ? "" : item.id);
                  }}
                >
                  <View style={styles.faqTopRow}>
                    <Text style={styles.faqQuestion}>{item.question}</Text>
                    <Ionicons
                      name={isExpanded ? "remove" : "add"}
                      size={18}
                      color={colors.ink}
                    />
                  </View>
                  {isExpanded ? (
                    <Text style={styles.faqAnswer}>{item.answer}</Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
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

function SupportTopicCard({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress?: () => void;
}) {
  return (
    <Pressable style={styles.topicCard} onPress={onPress}>
      <View style={styles.topicIconWrap}>
        <Ionicons name={icon} size={18} color={colors.ink} />
      </View>
      <View style={styles.topicCopy}>
        <Text style={styles.topicTitle}>{title}</Text>
        <Text style={styles.topicSubtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="arrow-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

function formatStatusLabel(status: string) {
  switch (status) {
    case "placed":
      return "Placed";
    case "confirmed":
      return "Confirmed";
    case "preparing":
      return "Preparing";
    case "picked_up":
      return "Picked up";
    case "delivered":
      return "Delivered";
    case "cancelled_by_user":
      return "Cancelled by you";
    case "cancelled_by_restaurant":
      return "Restaurant cancelled";
    default:
      return status;
  }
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
    top: -52,
    right: -20,
    width: 176,
    height: 176,
    borderRadius: radius.full,
    backgroundColor: "#FFD894",
  },
  heroGlowSecondary: {
    position: "absolute",
    bottom: -60,
    left: -40,
    width: 156,
    height: 156,
    borderRadius: radius.full,
    backgroundColor: "#FFC0D4",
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
    backgroundColor: "rgba(255,255,255,0.9)",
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
  quickGrid: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  quickCard: {
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    ...shadows.soft,
  },
  quickIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  quickCopy: {
    flex: 1,
    gap: 2,
  },
  quickTitle: {
    ...typography.label,
    color: colors.ink,
  },
  quickSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  orderCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    ...shadows.soft,
  },
  orderIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.rose,
  },
  orderCopy: {
    flex: 1,
    gap: 2,
  },
  orderTitle: {
    ...typography.label,
    color: colors.ink,
  },
  orderSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  orderCta: {
    minHeight: 36,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.ink,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  orderCtaText: {
    ...typography.caption,
    color: colors.surface,
  },
  topicStack: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  topicCard: {
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    ...shadows.soft,
  },
  topicIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  topicCopy: {
    flex: 1,
    gap: 2,
  },
  topicTitle: {
    ...typography.label,
    color: colors.ink,
  },
  topicSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  faqStack: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  faqCard: {
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    gap: spacing.sm,
    ...shadows.soft,
  },
  faqTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  faqQuestion: {
    ...typography.label,
    color: colors.ink,
    flex: 1,
  },
  faqAnswer: {
    ...typography.body,
    color: colors.muted,
  },
});
