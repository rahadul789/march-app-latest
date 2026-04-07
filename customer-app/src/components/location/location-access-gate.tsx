import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { InlineLoader } from "@/src/components/ui/inline-loader";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";

type LocationAccessGateProps = {
  mode: "intro" | "denied";
  isLoading: boolean;
  onRequestLocation: () => void;
  onOpenSettings: () => void;
};

export function LocationAccessGate({
  mode,
  isLoading,
  onRequestLocation,
  onOpenSettings,
}: LocationAccessGateProps) {
  const insets = useSafeAreaInsets();
  const isDenied = mode === "denied";

  return (
    <View style={styles.overlay}>
      <View style={styles.backdrop} />

      <View
        style={[
          styles.panel,
          {
            paddingTop: Math.max(insets.top, spacing.lg) + spacing.md,
            paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.lg,
          },
        ]}
      >
        <View style={styles.heroOrbWarm} />
        <View style={styles.heroOrbCool} />

        <View style={styles.hero}>
          <View style={styles.badge}>
            <Ionicons name="sparkles" size={14} color={colors.surface} />
            <Text style={styles.badgeText}>1 min setup</Text>
          </View>

          <View style={styles.visualCard}>
            <View style={styles.visualPhone}>
              <View style={styles.visualPhoneNotch} />
              <View style={styles.visualBubble}>
                <Ionicons name="location-sharp" size={36} color={colors.rose} />
              </View>
              <View style={styles.visualRoute} />
              <View style={styles.visualDotPrimary} />
              <View style={styles.visualDotSecondary} />
            </View>
          </View>

          <View style={styles.copy}>
            <Text style={styles.title}>
              {isDenied ? "Location is off right now" : "Find food near you"}
            </Text>
            <Text style={styles.subtitle}>
              {isDenied
                ? "Turn on location to unlock nearby restaurants, accurate ETA, and smoother delivery."
                : "Use your current location so the app feels fast, relevant, and easy from the first tap."}
            </Text>
          </View>

          <View style={styles.reasonRow}>
            <ReasonPill icon="restaurant-outline" label="Nearby picks" />
            <ReasonPill icon="time-outline" label="Sharper ETA" />
            <ReasonPill icon="flash-outline" label="Faster checkout" />
          </View>
        </View>

        <View style={styles.actionsCard}>
          <Pressable
            disabled={isLoading}
            onPress={isDenied ? onOpenSettings : onRequestLocation}
            style={[styles.primaryButton, isLoading && styles.primaryButtonDisabled]}
          >
            {isLoading ? (
              <InlineLoader tint={colors.surface} />
            ) : (
              <Ionicons
                name={isDenied ? "settings-outline" : "locate"}
                size={18}
                color={colors.surface}
              />
            )}
            <Text style={styles.primaryButtonText}>
              {isDenied ? "Open settings" : "Use current location"}
            </Text>
          </Pressable>

        </View>
      </View>
    </View>
  );
}

type ReasonPillProps = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
};

function ReasonPill({ icon, label }: ReasonPillProps) {
  return (
    <View style={styles.reasonPill}>
      <Ionicons name={icon} size={14} color={colors.ink} />
      <Text style={styles.reasonPillText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#FFF7EF",
  },
  panel: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
  },
  heroOrbWarm: {
    position: "absolute",
    top: 70,
    right: -60,
    width: 220,
    height: 220,
    borderRadius: 999,
    backgroundColor: "#FFD978",
    opacity: 0.72,
  },
  heroOrbCool: {
    position: "absolute",
    bottom: 150,
    left: -70,
    width: 240,
    height: 240,
    borderRadius: 999,
    backgroundColor: "#FFB0C8",
    opacity: 0.46,
  },
  hero: {
    gap: spacing.md,
  },
  badge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.ink,
  },
  badgeText: {
    ...typography.small,
    color: colors.surface,
  },
  visualCard: {
    minHeight: 220,
    alignItems: "center",
    justifyContent: "center",
  },
  visualPhone: {
    width: 192,
    height: 240,
    borderRadius: 36,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.card,
  },
  visualPhoneNotch: {
    position: "absolute",
    top: 12,
    width: 72,
    height: 10,
    borderRadius: radius.full,
    backgroundColor: "#EEF1F7",
  },
  visualBubble: {
    width: 92,
    height: 92,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF0E5",
  },
  visualRoute: {
    position: "absolute",
    bottom: 54,
    width: 100,
    height: 14,
    borderRadius: radius.full,
    backgroundColor: "#FFE2D4",
  },
  visualDotPrimary: {
    position: "absolute",
    top: 54,
    right: 38,
    width: 12,
    height: 12,
    borderRadius: 999,
    backgroundColor: colors.sky,
  },
  visualDotSecondary: {
    position: "absolute",
    bottom: 36,
    left: 34,
    width: 10,
    height: 10,
    borderRadius: 999,
    backgroundColor: colors.mint,
  },
  copy: {
    gap: spacing.xs,
  },
  title: {
    ...typography.display,
    color: colors.ink,
  },
  subtitle: {
    ...typography.body,
    color: colors.muted,
  },
  reasonRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  reasonPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,0.78)",
  },
  reasonPillText: {
    ...typography.small,
    color: colors.ink,
  },
  actionsCard: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.xxl,
    backgroundColor: "rgba(255,255,255,0.92)",
    ...shadows.card,
  },
  primaryButton: {
    height: 56,
    borderRadius: radius.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: colors.ink,
  },
  primaryButtonDisabled: {
    opacity: 0.75,
  },
  primaryButtonText: {
    ...typography.label,
    color: colors.surface,
  },
});
