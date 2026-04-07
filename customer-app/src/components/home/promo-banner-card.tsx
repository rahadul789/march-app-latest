import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radius, shadows, spacing, typography } from "@/src/theme";
import type { PromoBanner } from "@/src/types/models";

type PromoBannerCardProps = {
  banner: PromoBanner;
};

export function PromoBannerCard({ banner }: PromoBannerCardProps) {
  return (
    <Pressable
      onPress={() => {
        void Haptics.selectionAsync();
      }}
      style={[
        styles.container,
        {
          backgroundColor: banner.primaryColor,
        },
      ]}
    >
      <View
        style={[
          styles.glow,
          {
            backgroundColor: banner.secondaryColor,
          },
        ]}
      />
      <View style={styles.labelRow}>
        <Text style={styles.label}>{banner.label}</Text>
        <Ionicons name="sparkles" size={16} color={colors.surface} />
      </View>
      <Text style={styles.title}>{banner.title}</Text>
      <Text style={styles.subtitle}>{banner.subtitle}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 278,
    minHeight: 170,
    overflow: "hidden",
    borderRadius: radius.xxl,
    padding: spacing.lg,
    gap: spacing.sm,
    ...shadows.card,
  },
  glow: {
    position: "absolute",
    width: 170,
    height: 170,
    borderRadius: 999,
    top: -42,
    right: -36,
    opacity: 0.55,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: {
    ...typography.caption,
    color: colors.surface,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  title: {
    ...typography.title,
    color: colors.surface,
    maxWidth: "82%",
  },
  subtitle: {
    ...typography.body,
    color: "rgba(255,255,255,0.9)",
    maxWidth: "86%",
  },
});
