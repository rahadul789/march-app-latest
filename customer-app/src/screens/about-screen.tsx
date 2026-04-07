import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, radius, shadows, spacing, typography } from "@/src/theme";

const stackItems = [
  {
    id: "expo",
    title: "Expo + React Native",
    subtitle: "Fast mobile foundation with native-ready routing and smooth iteration.",
    icon: "phone-portrait-outline" as const,
    tint: "#FFE9F1",
  },
  {
    id: "zustand",
    title: "Zustand state",
    subtitle: "Lightweight global state for cart, profile, search, and flows.",
    icon: "layers-outline" as const,
    tint: "#FFF1E8",
  },
  {
    id: "typed",
    title: "Typed routes",
    subtitle: "Cleaner navigation and safer screen-to-screen linking.",
    icon: "git-branch-outline" as const,
    tint: "#EAF2FF",
  },
];

const policyItems = [
  {
    id: "privacy",
    title: "Privacy first",
    subtitle: "Location, payment preference, and order data should stay purposeful and minimal.",
    icon: "shield-checkmark-outline" as const,
  },
  {
    id: "support",
    title: "Need help?",
    subtitle: "Support and refund help are already connected from your profile.",
    icon: "chatbubble-ellipses-outline" as const,
    route: "/support" as const,
  },
];

export function AboutScreen() {
  const appName = Constants.expoConfig?.name ?? "Customer App";
  const appVersion = Constants.expoConfig?.version ?? "1.0.0";
  const sdkVersion = Constants.expoConfig?.sdkVersion ?? "Expo SDK";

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
            <View style={styles.versionBadge}>
              <Text style={styles.versionBadgeText}>v{appVersion}</Text>
            </View>
          </View>

          <Text style={styles.kicker}>About</Text>
          <Text style={styles.title}>{appName}</Text>
          <Text style={styles.subtitle}>
            A colorful, fast, Gen-Z friendly food delivery experience built to
            feel clear from browse to checkout.
          </Text>

          <View style={styles.heroStatRow}>
            <StatPill icon="sparkles-outline" text="Customer app" />
            <StatPill icon="code-slash-outline" text={sdkVersion} />
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="What this app focuses on"
            subtitle="Speed, clear UI, and smooth repeat ordering"
          />

          <View style={styles.featureStack}>
            <FeatureCard
              icon="flash-outline"
              title="Fast by default"
              subtitle="Light state management, clean lists, and simple flow decisions keep the app feeling quick."
            />
            <FeatureCard
              icon="color-palette-outline"
              title="Playful but understandable"
              subtitle="The UI stays colorful and modern, but important actions still remain easy to spot."
            />
            <FeatureCard
              icon="cart-outline"
              title="Built around real ordering"
              subtitle="Addresses, offers, customization, checkout, tracking, reviews, and support are all connected."
            />
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Built with"
            subtitle="Core tools powering this customer app"
          />

          <View style={styles.cardStack}>
            {stackItems.map((item) => (
              <View key={item.id} style={styles.stackCard}>
                <View
                  style={[styles.stackIconWrap, { backgroundColor: item.tint }]}
                >
                  <Ionicons name={item.icon} size={18} color={colors.ink} />
                </View>
                <View style={styles.stackCopy}>
                  <Text style={styles.stackTitle}>{item.title}</Text>
                  <Text style={styles.stackSubtitle}>{item.subtitle}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Privacy and support"
            subtitle="The basics people usually want to confirm"
          />

          <View style={styles.cardStack}>
            {policyItems.map((item) => (
              <Pressable
                key={item.id}
                style={styles.policyCard}
                onPress={() => {
                  if (item.route) {
                    router.push(item.route);
                  }
                }}
              >
                <View style={styles.policyIconWrap}>
                  <Ionicons name={item.icon} size={18} color={colors.ink} />
                </View>
                <View style={styles.policyCopy}>
                  <Text style={styles.policyTitle}>{item.title}</Text>
                  <Text style={styles.policySubtitle}>{item.subtitle}</Text>
                </View>
                {item.route ? (
                  <Ionicons
                    name="arrow-forward"
                    size={18}
                    color={colors.muted}
                  />
                ) : null}
              </Pressable>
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

function StatPill({
  icon,
  text,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
}) {
  return (
    <View style={styles.statPill}>
      <Ionicons name={icon} size={14} color={colors.ink} />
      <Text style={styles.statPillText}>{text}</Text>
    </View>
  );
}

function FeatureCard({
  icon,
  title,
  subtitle,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
}) {
  return (
    <View style={styles.featureCard}>
      <View style={styles.featureIconWrap}>
        <Ionicons name={icon} size={18} color={colors.ink} />
      </View>
      <View style={styles.featureCopy}>
        <Text style={styles.featureTitle}>{title}</Text>
        <Text style={styles.featureSubtitle}>{subtitle}</Text>
      </View>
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
    top: -48,
    right: -24,
    width: 170,
    height: 170,
    borderRadius: radius.full,
    backgroundColor: "#FFD894",
  },
  heroGlowSecondary: {
    position: "absolute",
    bottom: -60,
    left: -40,
    width: 150,
    height: 150,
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
  versionBadge: {
    minHeight: 38,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  versionBadgeText: {
    ...typography.caption,
    color: colors.coral,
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
    maxWidth: "95%",
  },
  heroStatRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  statPill: {
    minHeight: 38,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
    backgroundColor: colors.surface,
  },
  statPillText: {
    ...typography.small,
    color: colors.ink,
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
  featureStack: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  featureCard: {
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    ...shadows.soft,
  },
  featureIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  featureCopy: {
    flex: 1,
    gap: 2,
  },
  featureTitle: {
    ...typography.label,
    color: colors.ink,
  },
  featureSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  cardStack: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  stackCard: {
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    ...shadows.soft,
  },
  stackIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  stackCopy: {
    flex: 1,
    gap: 2,
  },
  stackTitle: {
    ...typography.label,
    color: colors.ink,
  },
  stackSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  policyCard: {
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    ...shadows.soft,
  },
  policyIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  policyCopy: {
    flex: 1,
    gap: 2,
  },
  policyTitle: {
    ...typography.label,
    color: colors.ink,
  },
  policySubtitle: {
    ...typography.small,
    color: colors.muted,
  },
});
