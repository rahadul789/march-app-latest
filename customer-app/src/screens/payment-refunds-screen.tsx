import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, radius, shadows, spacing, typography } from "@/src/theme";

const paymentIssueCards = [
  {
    id: "failed",
    icon: "close-circle-outline" as const,
    tint: "#FFE7EE",
    title: "Payment failed",
    body:
      "Check your network and balance first, then try one more time. Repeated taps can create confusion around duplicate attempts.",
  },
  {
    id: "charged",
    icon: "alert-circle-outline" as const,
    tint: "#FFF0D8",
    title: "Charged but order not confirmed",
    body:
      "Wait a short moment and refresh your orders. If the order still does not appear, contact support with the transaction details.",
  },
  {
    id: "pending",
    icon: "time-outline" as const,
    tint: "#EAF2FF",
    title: "bKash still pending",
    body:
      "Sometimes wallet confirmation takes a little time to reflect. If it stays pending for too long, share the transaction ID with support.",
  },
  {
    id: "cod",
    icon: "cash-outline" as const,
    tint: "#EAFBF4",
    title: "Cash on delivery unavailable",
    body:
      "COD may not show for some restaurants, offers, or delivery zones. In that case, use the available payment method for checkout.",
  },
];

const refundChecklist = [
  "Refunds usually go back to the original payment method",
  "Cancelled orders before handoff are the clearest refund case",
  "If the order was COD, there is no payment to refund because nothing was charged yet",
  "Wrong or missing item reviews may need a quick photo",
  "bKash refunds can take a little time depending on the provider",
];

export function PaymentRefundsScreen() {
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
              <Ionicons name="wallet-outline" size={14} color={colors.coral} />
              <Text style={styles.heroBadgeText}>Payment Help</Text>
            </View>
          </View>

          <Text style={styles.title}>Payment and refund help, without the stress</Text>
          <Text style={styles.subtitle}>
            Failed payments, pending bKash, COD limits, and refund timing all stay
            easier to understand here.
          </Text>

          <View style={styles.heroInfoCard}>
            <View style={styles.heroInfoIcon}>
              <Ionicons name="shield-checkmark-outline" size={18} color={colors.ink} />
            </View>
            <View style={styles.heroInfoCopy}>
              <Text style={styles.heroInfoTitle}>Fastest way to get help</Text>
              <Text style={styles.heroInfoText}>
                Keep your order ID and payment details ready before contacting
                support.
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Common payment issues"
            subtitle="These are the questions users ask most often"
          />

          <View style={styles.issueStack}>
            {paymentIssueCards.map((item) => (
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
            title="Refund basics"
            subtitle="What usually happens when money has to come back"
          />

          <View style={styles.tipCard}>
            {refundChecklist.map((item) => (
              <View key={item} style={styles.tipRow}>
                <View style={styles.tipDot} />
                <Text style={styles.tipText}>{item}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Need written support?"
            subtitle="Use chat for speed or email when you want a clear trail"
          />

          <View style={styles.ctaRow}>
            <Pressable
              style={styles.secondaryAction}
              onPress={() => {
                router.push("/support-chat");
              }}
            >
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={18}
                color={colors.ink}
              />
              <Text style={styles.secondaryActionText}>Open live chat</Text>
            </Pressable>
            <Pressable
              style={styles.secondaryAction}
              onPress={() => {
                const subject = encodeURIComponent("Payment or refund support");
                const body = encodeURIComponent(
                  "Hi support team,\n\nI need help with a payment or refund issue.\n\nOrder ID:\nPayment method:\nTransaction ID (if any):\nIssue summary:\n",
                );

                void Linking.openURL(
                  `mailto:support@omt.app?subject=${subject}&body=${body}`,
                );
              }}
            >
              <Ionicons name="mail-outline" size={18} color={colors.ink} />
              <Text style={styles.secondaryActionText}>Email support</Text>
            </Pressable>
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
    top: -56,
    right: -22,
    width: 174,
    height: 174,
    borderRadius: radius.full,
    backgroundColor: "#FFD894",
  },
  heroGlowSecondary: {
    position: "absolute",
    bottom: -68,
    left: -48,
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
    backgroundColor: "rgba(255,255,255,0.92)",
  },
  heroBadgeText: {
    ...typography.caption,
    color: colors.coral,
  },
  title: {
    ...typography.display,
    color: colors.ink,
    maxWidth: "94%",
  },
  subtitle: {
    ...typography.body,
    color: colors.muted,
    maxWidth: "94%",
  },
  heroInfoCard: {
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    ...shadows.soft,
  },
  heroInfoIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  heroInfoCopy: {
    flex: 1,
    gap: 4,
  },
  heroInfoTitle: {
    ...typography.label,
    color: colors.ink,
  },
  heroInfoText: {
    ...typography.body,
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
  ctaRow: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  secondaryAction: {
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    ...shadows.soft,
  },
  secondaryActionText: {
    ...typography.label,
    color: colors.ink,
  },
});
