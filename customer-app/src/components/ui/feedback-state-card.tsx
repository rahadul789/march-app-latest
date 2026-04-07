import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radius, shadows, spacing, typography } from "@/src/theme";

type Tone = "cool" | "warm" | "neutral";

type FeedbackStateCardProps = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  tone?: Tone;
};

const toneMap: Record<
  Tone,
  { iconBg: string; iconColor: string; cardBg: string; borderColor: string }
> = {
  cool: {
    iconBg: "#E6F0FF",
    iconColor: colors.sky,
    cardBg: colors.surface,
    borderColor: "#DCE8FF",
  },
  warm: {
    iconBg: "#FFF1E8",
    iconColor: colors.coral,
    cardBg: colors.surface,
    borderColor: "#FFDCCB",
  },
  neutral: {
    iconBg: colors.surfaceMuted,
    iconColor: colors.ink,
    cardBg: colors.surface,
    borderColor: colors.border,
  },
};

export function FeedbackStateCard({
  icon,
  title,
  subtitle,
  primaryActionLabel,
  onPrimaryAction,
  secondaryActionLabel,
  onSecondaryAction,
  tone = "warm",
}: FeedbackStateCardProps) {
  const palette = toneMap[tone];

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.cardBg,
          borderColor: palette.borderColor,
        },
      ]}
    >
      <View
        style={[
          styles.iconWrap,
          {
            backgroundColor: palette.iconBg,
          },
        ]}
      >
        <Ionicons name={icon} size={24} color={palette.iconColor} />
      </View>

      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>

      {primaryActionLabel || secondaryActionLabel ? (
        <View style={styles.actionsRow}>
          {secondaryActionLabel && onSecondaryAction ? (
            <Pressable style={styles.secondaryButton} onPress={onSecondaryAction}>
              <Text style={styles.secondaryButtonText}>{secondaryActionLabel}</Text>
            </Pressable>
          ) : null}

          {primaryActionLabel && onPrimaryAction ? (
            <Pressable style={styles.primaryButton} onPress={onPrimaryAction}>
              <Text style={styles.primaryButtonText}>{primaryActionLabel}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    borderRadius: radius.xxl,
    borderWidth: 1,
    alignItems: "center",
    gap: spacing.sm,
    ...shadows.soft,
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    ...typography.title,
    color: colors.ink,
    textAlign: "center",
  },
  subtitle: {
    ...typography.body,
    color: colors.muted,
    textAlign: "center",
    maxWidth: 320,
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  primaryButton: {
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ink,
  },
  primaryButtonText: {
    ...typography.label,
    color: colors.surface,
  },
  secondaryButton: {
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  secondaryButtonText: {
    ...typography.label,
    color: colors.ink,
  },
});
