import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuthStore } from "@/src/store/auth-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";

export function AuthScreen() {
  const pendingRedirect = useAuthStore((state) => state.pendingRedirect);
  const signInWithGoogle = useAuthStore((state) => state.signInWithGoogle);
  const setPendingRedirect = useAuthStore((state) => state.setPendingRedirect);

  function finishAuth() {
    router.replace(pendingRedirect ?? "/");
  }

  function handleGoogleSignIn() {
    const target = signInWithGoogle();

    if (target === "/checkout") {
      setPendingRedirect("/checkout");
      router.replace("/login-phone");
      return;
    }

    finishAuth();
  }

  const title =
    pendingRedirect === "/checkout"
      ? "Log in before checkout"
      : pendingRedirect === "/(tabs)/orders"
        ? "Log in to see your orders"
        : pendingRedirect === "/(tabs)/profile"
          ? "Log in to open your profile"
          : "Log in to continue";
  const subtitle =
    pendingRedirect === "/checkout"
      ? "Sign in and we will take you straight back to checkout."
      : pendingRedirect === "/(tabs)/orders"
        ? "Your order updates and tracking stay linked to your account."
        : pendingRedirect === "/(tabs)/profile"
          ? "Your preferences, locations, and payment details live here."
          : "Use Google or your phone number to continue.";

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={20} color={colors.ink} />
          </Pressable>
        </View>

        <View style={styles.hero}>
          <View style={styles.glowPrimary} />
          <View style={styles.glowSecondary} />

          <View style={styles.badge}>
            <Ionicons name="sparkles-outline" size={14} color={colors.coral} />
            <Text style={styles.badgeText}>Quick sign-in</Text>
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>

        <View style={styles.actionStack}>
          <Pressable style={styles.primaryButton} onPress={handleGoogleSignIn}>
            <View style={styles.googleIconWrap}>
              <Text style={styles.googleIconText}>G</Text>
            </View>
            <View style={styles.actionCopy}>
              <Text style={styles.primaryTitle}>Continue with Google</Text>
              <Text style={styles.primarySubtitle}>Fastest on this device</Text>
            </View>
            <Ionicons name="arrow-forward" size={18} color={colors.surface} />
          </Pressable>

          <Pressable
            style={styles.secondaryButton}
            onPress={() => {
              router.push("/login-phone");
            }}
          >
            <View style={styles.secondaryIconWrap}>
              <Ionicons name="call-outline" size={18} color={colors.ink} />
            </View>
            <View style={styles.actionCopy}>
              <Text style={styles.secondaryTitle}>Use phone number</Text>
              <Text style={styles.secondarySubtitle}>We will verify with OTP</Text>
            </View>
            <Ionicons name="arrow-forward" size={18} color={colors.ink} />
          </Pressable>
        </View>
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
    gap: spacing.xl,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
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
  hero: {
    overflow: "hidden",
    marginHorizontal: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
    borderRadius: radius.hero,
    backgroundColor: "#FFF0E3",
    gap: spacing.sm,
    ...shadows.card,
  },
  glowPrimary: {
    position: "absolute",
    top: -34,
    right: -14,
    width: 132,
    height: 132,
    borderRadius: radius.full,
    backgroundColor: "#FFD894",
  },
  glowSecondary: {
    position: "absolute",
    bottom: -44,
    left: -24,
    width: 126,
    height: 126,
    borderRadius: radius.full,
    backgroundColor: "#FFC0D4",
  },
  badge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,0.88)",
  },
  badgeText: {
    ...typography.caption,
    color: colors.coral,
  },
  title: {
    ...typography.display,
    color: colors.ink,
  },
  subtitle: {
    ...typography.body,
    color: colors.muted,
    maxWidth: 320,
  },
  actionStack: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  primaryButton: {
    minHeight: 62,
    paddingHorizontal: spacing.md,
    borderRadius: radius.xxl,
    backgroundColor: colors.ink,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    ...shadows.card,
  },
  secondaryButton: {
    minHeight: 62,
    paddingHorizontal: spacing.md,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    ...shadows.soft,
  },
  googleIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  googleIconText: {
    ...typography.title,
    color: colors.ink,
  },
  secondaryIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF1E8",
  },
  actionCopy: {
    flex: 1,
    gap: 2,
  },
  primaryTitle: {
    ...typography.label,
    color: colors.surface,
  },
  primarySubtitle: {
    ...typography.small,
    color: "rgba(255,255,255,0.74)",
  },
  secondaryTitle: {
    ...typography.label,
    color: colors.ink,
  },
  secondarySubtitle: {
    ...typography.small,
    color: colors.muted,
  },
});
