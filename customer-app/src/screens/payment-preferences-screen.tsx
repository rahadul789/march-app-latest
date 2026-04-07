import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useProfileStore } from "@/src/store/profile-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";
import type { PaymentMethod } from "@/src/types/models";

const paymentOptions: {
  id: PaymentMethod;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  tint: string;
}[] = [
  {
    id: "bkash",
    title: "bKash",
    subtitle: "Fastest for quick repeat checkout",
    icon: "phone-portrait-outline",
    tint: "#FFE7F1",
  },
  {
    id: "cod",
    title: "Cash on delivery",
    subtitle: "Keep it flexible at the door",
    icon: "cash-outline",
    tint: "#FFF3E5",
  },
];

export function PaymentPreferencesScreen() {
  const preferredPaymentMethod = useProfileStore(
    (state) => state.preferredPaymentMethod,
  );
  const setPreferredPaymentMethod = useProfileStore(
    (state) => state.setPreferredPaymentMethod,
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={20} color={colors.ink} />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.kicker}>Payment</Text>
            <Text style={styles.title}>Choose your preferred payment</Text>
            <Text style={styles.subtitle}>
              This option will stay preselected during checkout.
            </Text>
          </View>
        </View>

        <View style={styles.cardStack}>
          {paymentOptions.map((option) => {
            const isActive = preferredPaymentMethod === option.id;

            return (
              <Pressable
                key={option.id}
                style={[styles.paymentCard, isActive && styles.paymentCardActive]}
                onPress={() => {
                  setPreferredPaymentMethod(option.id);
                }}
              >
                <View style={[styles.paymentIconWrap, { backgroundColor: option.tint }]}>
                  <Ionicons name={option.icon} size={18} color={colors.ink} />
                </View>
                <View style={styles.paymentCopy}>
                  <View style={styles.paymentTitleRow}>
                    <Text style={styles.paymentTitle}>{option.title}</Text>
                    {isActive ? (
                      <View style={styles.preferredBadge}>
                        <Text style={styles.preferredBadgeText}>Preferred</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.paymentSubtitle}>{option.subtitle}</Text>
                </View>
                <Ionicons
                  name={isActive ? "radio-button-on" : "radio-button-off-outline"}
                  size={18}
                  color={isActive ? colors.rose : colors.muted}
                />
              </Pressable>
            );
          })}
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
    gap: spacing.lg,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    flexDirection: "row",
    gap: spacing.md,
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
  headerCopy: {
    flex: 1,
    gap: 2,
  },
  kicker: {
    ...typography.caption,
    color: colors.rose,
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
  },
  cardStack: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  paymentCard: {
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    ...shadows.soft,
  },
  paymentCardActive: {
    backgroundColor: "#FFF1E8",
    borderColor: colors.rose,
    ...shadows.card,
  },
  paymentIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  paymentCopy: {
    flex: 1,
    gap: 2,
  },
  paymentTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  paymentTitle: {
    ...typography.label,
    color: colors.ink,
    flex: 1,
  },
  paymentSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  preferredBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
  },
  preferredBadgeText: {
    ...typography.caption,
    color: colors.rose,
  },
});
