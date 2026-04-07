import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useProfileStore } from "@/src/store/profile-store";
import type { AppLanguage } from "@/src/store/profile-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";

const languageOptions: { id: AppLanguage; title: string; subtitle: string }[] = [
  {
    id: "English",
    title: "English",
    subtitle: "Keep menus, checkout, and help in English.",
  },
  {
    id: "Bangla",
    title: "Bangla",
    subtitle: "Prefer a Bangla-first experience later on.",
  },
];

export function LanguagePreferencesScreen() {
  const language = useProfileStore((state) => state.language);
  const setLanguage = useProfileStore((state) => state.setLanguage);

  useEffect(() => {
    if (language === "Bangla") {
      setLanguage("English");
    }
  }, [language, setLanguage]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => {
              router.back();
            }}
          >
            <Ionicons name="chevron-back" size={20} color={colors.ink} />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.title}>Language</Text>
            <Text style={styles.subtitle}>
              Set the language style you want the app to follow.
            </Text>
          </View>
        </View>

        <View style={styles.cardStack}>
          {languageOptions.map((option) => {
            const isActive = language === option.id;
            const isDisabled = option.id === "Bangla";

            return (
              <Pressable
                key={option.id}
                style={[
                  styles.optionCard,
                  isActive && styles.optionCardActive,
                  isDisabled && styles.optionCardDisabled,
                ]}
                onPress={() => {
                  if (isDisabled) {
                    return;
                  }
                  setLanguage(option.id);
                  router.back();
                }}
                disabled={isDisabled}
              >
                <View style={styles.optionCopy}>
                  <View style={styles.optionTitleRow}>
                    <Text style={styles.optionTitle}>{option.title}</Text>
                    {isDisabled ? (
                      <View style={styles.comingSoonBadge}>
                        <Text style={styles.comingSoonBadgeText}>Soon</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.optionSubtitle}>{option.subtitle}</Text>
                </View>
                <Ionicons
                  name={isActive ? "radio-button-on" : "radio-button-off-outline"}
                  size={20}
                  color={
                    isDisabled ? colors.border : isActive ? colors.rose : colors.muted
                  }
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
  optionCard: {
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    ...shadows.soft,
  },
  optionCardActive: {
    borderWidth: 1,
    borderColor: "#F6BFD0",
    backgroundColor: "#FFF5F8",
  },
  optionCardDisabled: {
    opacity: 0.68,
  },
  optionCopy: {
    flex: 1,
    gap: 2,
  },
  optionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  optionTitle: {
    ...typography.label,
    color: colors.ink,
  },
  optionSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  comingSoonBadge: {
    paddingHorizontal: spacing.xs,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
  },
  comingSoonBadgeText: {
    ...typography.caption,
    color: colors.muted,
  },
});
