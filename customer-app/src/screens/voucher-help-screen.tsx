import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, radius, shadows, spacing, typography } from "@/src/theme";

const voucherIssueCards = [
  {
    id: "minimum",
    icon: "receipt-outline" as const,
    tint: "#FFF0D8",
    title: "Minimum order not reached",
    body:
      "Some codes only work after your subtotal reaches a required amount. Extras like delivery fee usually do not count toward that rule.",
  },
  {
    id: "restaurant",
    icon: "storefront-outline" as const,
    tint: "#EAFBF4",
    title: "Selected restaurant is not eligible",
    body:
      "Many deals work only on selected restaurants, categories, or campaign partners. A code may work in one place but not another.",
  },
  {
    id: "payment",
    icon: "wallet-outline" as const,
    tint: "#E9F1FF",
    title: "Payment method restriction",
    body:
      "Some vouchers only work with bKash or only with cash on delivery. Switch the payment method if the campaign requires it.",
  },
  {
    id: "expiry",
    icon: "time-outline" as const,
    tint: "#FFE7EE",
    title: "Expired or already used",
    body:
      "Promo codes can expire, pause, or become unavailable after one successful use. One voucher at a time is the safest rule to expect.",
  },
];

const voucherChecklist = [
  "Check the minimum order amount first",
  "Confirm the restaurant is included in the offer",
  "Use the payment method required by the campaign",
  "Try one voucher only, not multiple discounts together",
];

export function VoucherHelpScreen() {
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
              <Ionicons name="pricetag-outline" size={14} color={colors.coral} />
              <Text style={styles.heroBadgeText}>Voucher Help</Text>
            </View>
          </View>

          <Text style={styles.title}>Offer and voucher rules, made clearer</Text>
          <Text style={styles.subtitle}>
            If a deal does not apply, these are the most common reasons and the
            quickest checks to try first.
          </Text>

          <View style={styles.heroInfoCard}>
            <View style={styles.heroInfoIcon}>
              <Ionicons name="checkmark-done-outline" size={18} color={colors.ink} />
            </View>
            <View style={styles.heroInfoCopy}>
              <Text style={styles.heroInfoTitle}>Fast rule to remember</Text>
              <Text style={styles.heroInfoText}>
                One voucher at a time, with the right subtotal and eligible
                payment method.
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Why a voucher may not work"
            subtitle="These are the reasons users hit most often"
          />

          <View style={styles.issueStack}>
            {voucherIssueCards.map((item) => (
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
            title="Before you try again"
            subtitle="A quick checklist saves time at cart or checkout"
          />

          <View style={styles.tipCard}>
            {voucherChecklist.map((item) => (
              <View key={item} style={styles.tipRow}>
                <View style={styles.tipDot} />
                <Text style={styles.tipText}>{item}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Still looks valid?"
            subtitle="Use a support path if the campaign should still work"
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
                router.push("/(tabs)/browse");
              }}
            >
              <Ionicons name="search-outline" size={18} color={colors.ink} />
              <Text style={styles.secondaryActionText}>Browse offers</Text>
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
    right: -24,
    width: 172,
    height: 172,
    borderRadius: radius.full,
    backgroundColor: "#FFD894",
  },
  heroGlowSecondary: {
    position: "absolute",
    bottom: -68,
    left: -48,
    width: 154,
    height: 154,
    borderRadius: radius.full,
    backgroundColor: "#FFBED2",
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
