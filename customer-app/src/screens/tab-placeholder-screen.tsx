import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, radius, shadows, spacing, typography } from "@/src/theme";

type TabPlaceholderScreenProps = {
  kicker: string;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  accentColor: string;
};

export function TabPlaceholderScreen({
  kicker,
  title,
  subtitle,
  icon,
  accentColor,
}: TabPlaceholderScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.content}>
        <View style={[styles.iconWrap, { backgroundColor: accentColor }]}>
          <Ionicons name={icon} size={34} color={colors.surface} />
        </View>
        <Text style={styles.kicker}>{kicker}</Text>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <View style={styles.noteCard}>
          <Text style={styles.noteTitle}>Foundation ready</Text>
          <Text style={styles.noteBody}>
            This tab is in place, so we can build the real flow next without
            reshuffling navigation.
          </Text>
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
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  iconWrap: {
    width: 88,
    height: 88,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.card,
  },
  kicker: {
    ...typography.caption,
    color: colors.muted,
    textTransform: "uppercase",
    letterSpacing: 1.1,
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
  noteCard: {
    width: "100%",
    maxWidth: 360,
    padding: spacing.lg,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    gap: spacing.xs,
    ...shadows.soft,
  },
  noteTitle: {
    ...typography.label,
    color: colors.ink,
  },
  noteBody: {
    ...typography.body,
    color: colors.muted,
  },
});
