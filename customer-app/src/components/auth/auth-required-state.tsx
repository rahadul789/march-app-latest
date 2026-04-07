import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuthStore, type AuthRedirect } from "@/src/store/auth-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";

type AuthRequiredStateProps = {
  title: string;
  subtitle: string;
  redirectTo: AuthRedirect;
  buttonLabel?: string;
};

export function AuthRequiredState({
  title,
  subtitle,
  redirectTo,
  buttonLabel = "Log in to continue",
}: AuthRequiredStateProps) {
  const setPendingRedirect = useAuthStore((state) => state.setPendingRedirect);

  function handleOpenAuth() {
    setPendingRedirect(redirectTo);
    router.push("/login");
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.wrap}>
        <View style={styles.card}>
          <View style={styles.iconWrap}>
            <Ionicons name="lock-closed-outline" size={28} color={colors.rose} />
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
          <Text style={styles.helperText}>
            You can still browse restaurants and build your cart before signing in.
          </Text>

          <Pressable style={styles.button} onPress={handleOpenAuth}>
            <Ionicons name="log-in-outline" size={18} color={colors.surface} />
            <Text style={styles.buttonText}>{buttonLabel}</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.shell,
  },
  wrap: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  card: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
    borderRadius: radius.hero,
    backgroundColor: colors.surface,
    alignItems: "center",
    gap: spacing.md,
    ...shadows.card,
  },
  iconWrap: {
    width: 82,
    height: 82,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFE8F0",
  },
  title: {
    ...typography.display,
    color: colors.ink,
    textAlign: "center",
  },
  subtitle: {
    ...typography.body,
    color: colors.muted,
    textAlign: "center",
    maxWidth: 320,
  },
  helperText: {
    ...typography.caption,
    color: colors.coral,
    textAlign: "center",
  },
  button: {
    minHeight: 54,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.full,
    backgroundColor: colors.ink,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  buttonText: {
    ...typography.label,
    color: colors.surface,
  },
});
