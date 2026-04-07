import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useEffect, useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { addOnGroupMap, variantGroupMap } from "@/src/data/customer-home";
import { formatCurrency } from "@/src/lib/format";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";
import type { CartSelectedOption, MenuItem } from "@/src/types/models";

type ItemCustomizationSheetProps = {
  item: MenuItem | null;
  visible: boolean;
  initialQuantity?: number;
  initialSelectedAddOns?: CartSelectedOption[];
  initialSelectedVariants?: CartSelectedOption[];
  onClose: () => void;
  onSubmit: (payload: {
    item: MenuItem;
    quantity: number;
    selectedAddOns: CartSelectedOption[];
    selectedVariants: CartSelectedOption[];
  }) => void;
};

export function ItemCustomizationSheet({
  item,
  visible,
  initialQuantity = 1,
  initialSelectedAddOns = [],
  initialSelectedVariants = [],
  onClose,
  onSubmit,
}: ItemCustomizationSheetProps) {
  const [selectedByGroup, setSelectedByGroup] = useState<Record<string, string[]>>(
    {},
  );
  const [selectedByVariantGroup, setSelectedByVariantGroup] = useState<
    Record<string, string[]>
  >({});
  const [quantity, setQuantity] = useState(1);

  const groups = useMemo(
    () =>
      item
        ? item.addOnGroupIds
            .map((groupId) => addOnGroupMap[groupId])
            .filter(Boolean)
        : [],
    [item],
  );

  const variantGroups = useMemo(
    () =>
      item
        ? item.variantGroupIds
            .map((groupId) => variantGroupMap[groupId])
            .filter(Boolean)
        : [],
    [item],
  );

  useEffect(() => {
    if (!item) {
      return;
    }

    const nextSelected: Record<string, string[]> = {};
    const nextSelectedVariants: Record<string, string[]> = {};

    groups.forEach((group) => {
      const preset = initialSelectedAddOns
        .filter((selected) => selected.groupId === group.id)
        .map((selected) => selected.optionId);

      if (preset.length) {
        nextSelected[group.id] = preset;
        return;
      }

      if (
        group.isRequired &&
        group.selectionType === "single" &&
        group.options.some((option) => option.isAvailable)
      ) {
        const firstAvailable = group.options.find((option) => option.isAvailable);
        if (firstAvailable) {
          nextSelected[group.id] = [firstAvailable.id];
        }
      }
    });

    variantGroups.forEach((group) => {
      const preset = initialSelectedVariants
        .filter((selected) => selected.groupId === group.id)
        .map((selected) => selected.optionId);

      if (preset.length) {
        nextSelectedVariants[group.id] = preset;
        return;
      }

      if (
        group.isRequired &&
        group.options.some((option) => option.isAvailable)
      ) {
        const firstAvailable = group.options.find((option) => option.isAvailable);
        if (firstAvailable) {
          nextSelectedVariants[group.id] = [firstAvailable.id];
        }
      }
    });

    setSelectedByGroup(nextSelected);
    setSelectedByVariantGroup(nextSelectedVariants);
    setQuantity(initialQuantity);
  }, [
    groups,
    initialQuantity,
    initialSelectedAddOns,
    initialSelectedVariants,
    item,
    variantGroups,
  ]);

  if (!visible || !item) {
    return null;
  }

  const selectedAddOns = Object.entries(selectedByGroup).flatMap(
    ([groupId, optionIds]) =>
      optionIds.map((optionId) => ({
        groupId,
        optionId,
      })),
  );

  const selectedVariants = Object.entries(selectedByVariantGroup).flatMap(
    ([groupId, optionIds]) =>
      optionIds.map((optionId) => ({
        groupId,
        optionId,
      })),
  );

  const extraPrice = selectedAddOns.reduce((total, selectedOption) => {
    const group = addOnGroupMap[selectedOption.groupId];
    const option = group?.options.find((item) => item.id === selectedOption.optionId);
    return total + (option?.price ?? 0);
  }, 0);
  const variantPrice = selectedVariants.reduce((total, selectedOption) => {
    const group = variantGroupMap[selectedOption.groupId];
    const option = group?.options.find((item) => item.id === selectedOption.optionId);
    return total + (option?.priceDelta ?? 0);
  }, 0);

  const effectivePrice = item.discountedPrice ?? item.basePrice;
  const totalPrice = (effectivePrice + extraPrice + variantPrice) * quantity;

  const missingRequired = groups.some((group) => {
    if (!group.isRequired) {
      return false;
    }

    return (selectedByGroup[group.id] ?? []).length < Math.max(group.minSelect, 1);
  }) || variantGroups.some((group) => {
    if (!group.isRequired) {
      return false;
    }

    return (selectedByVariantGroup[group.id] ?? []).length < Math.max(group.minSelect, 1);
  });

  function toggleOption(groupId: string, optionId: string) {
    const group = addOnGroupMap[groupId];
    if (!group) {
      return;
    }

    setSelectedByGroup((current) => {
      const selected = current[groupId] ?? [];

      if (group.selectionType === "single") {
        return {
          ...current,
          [groupId]: [optionId],
        };
      }

      const isSelected = selected.includes(optionId);
      if (isSelected) {
        const nextSelected = selected.filter((id) => id !== optionId);

        return {
          ...current,
          [groupId]: nextSelected,
        };
      }

      if (selected.length >= group.maxSelect) {
        return current;
      }

      return {
        ...current,
        [groupId]: [...selected, optionId],
      };
    });
  }

  function toggleVariant(groupId: string, optionId: string) {
    setSelectedByVariantGroup((current) => ({
      ...current,
      [groupId]: [optionId],
    }));
  }

  return (
    <View style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFillObject} onPress={onClose} />
      <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.headerRow}>
            <View style={styles.headerCopy}>
              <Text style={styles.kicker}>Customize</Text>
              <Text style={styles.title}>{item.name}</Text>
            </View>
            <Pressable style={styles.closeButton} onPress={onClose}>
              <Ionicons name="close" size={18} color={colors.ink} />
            </Pressable>
          </View>

          <View style={styles.heroCard}>
            <Image
              source={item.image}
              style={styles.heroImage}
              contentFit="cover"
              transition={120}
              cachePolicy="memory-disk"
            />
            <View style={styles.heroCopy}>
              <Text style={styles.heroTitle}>{item.name}</Text>
              <Text style={styles.heroDescription}>{item.description}</Text>
              <Text style={styles.heroPrice}>
                Starts from {formatCurrency(effectivePrice)}
              </Text>
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}
          >
            {groups.map((group) => {
              const selected = selectedByGroup[group.id] ?? [];
              const isMissingRequired =
                group.isRequired &&
                selected.length < Math.max(group.minSelect, 1);

              return (
                <View
                  key={group.id}
                  style={[
                    styles.groupCard,
                    isMissingRequired && styles.groupCardWarning,
                  ]}
                >
                  <View style={styles.groupHeader}>
                    <View style={styles.groupTitleWrap}>
                      <Text style={styles.groupTitle}>{group.name}</Text>
                      <Text style={styles.groupMeta}>
                        {group.isRequired ? "Required" : "Optional"} ·{" "}
                        {group.selectionType === "single"
                          ? "Pick 1"
                          : `Up to ${group.maxSelect}`}
                      </Text>
                    </View>
                    {group.isRequired ? (
                      <View style={styles.requiredBadge}>
                        <Text style={styles.requiredBadgeText}>Must pick</Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.optionsList}>
                    {group.options.map((option) => {
                      const isSelected = selected.includes(option.id);
                      const isDisabled =
                        !option.isAvailable ||
                        (!isSelected &&
                          group.selectionType === "multiple" &&
                          selected.length >= group.maxSelect);

                      return (
                        <Pressable
                          key={option.id}
                          disabled={isDisabled}
                          onPress={() => {
                            toggleOption(group.id, option.id);
                          }}
                          style={[
                            styles.optionCard,
                            isSelected && styles.optionCardSelected,
                            isDisabled && styles.optionCardDisabled,
                          ]}
                        >
                          <View
                            style={[
                              styles.optionIndicator,
                              isSelected && styles.optionIndicatorSelected,
                            ]}
                          >
                            {isSelected ? (
                              <Ionicons
                                name={
                                  group.selectionType === "single"
                                    ? "radio-button-on"
                                    : "checkmark"
                                }
                                size={13}
                                color={colors.surface}
                              />
                            ) : (
                              <Ionicons
                                name={
                                  group.selectionType === "single"
                                    ? "radio-button-off-outline"
                                    : "add"
                                }
                                size={13}
                                color={colors.muted}
                              />
                            )}
                          </View>

                          <View style={styles.optionCopy}>
                            <Text style={styles.optionTitle}>{option.name}</Text>
                            <Text style={styles.optionSubtitle}>
                              {option.price > 0
                                ? `+ ${formatCurrency(option.price)}`
                                : "Included"}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              );
            })}

            {variantGroups.map((group) => {
              const selected = selectedByVariantGroup[group.id] ?? [];
              const isMissingRequired =
                group.isRequired &&
                selected.length < Math.max(group.minSelect, 1);

              return (
                <View
                  key={group.id}
                  style={[
                    styles.groupCard,
                    isMissingRequired && styles.groupCardWarning,
                  ]}
                >
                  <View style={styles.groupHeader}>
                    <View style={styles.groupTitleWrap}>
                      <Text style={styles.groupTitle}>{group.name}</Text>
                      <Text style={styles.groupMeta}>Required · Pick 1</Text>
                    </View>
                    <View style={styles.requiredBadge}>
                      <Text style={styles.requiredBadgeText}>Required</Text>
                    </View>
                  </View>

                  <View style={styles.optionsList}>
                    {group.options.map((option) => {
                      const isSelected = selected.includes(option.id);
                      const isDisabled = !option.isAvailable;

                      return (
                        <Pressable
                          key={option.id}
                          disabled={isDisabled}
                          onPress={() => {
                            toggleVariant(group.id, option.id);
                          }}
                          style={[
                            styles.optionCard,
                            isSelected && styles.optionCardSelected,
                            isDisabled && styles.optionCardDisabled,
                          ]}
                        >
                          <View
                            style={[
                              styles.optionIndicator,
                              isSelected && styles.optionIndicatorSelected,
                            ]}
                          >
                            <Ionicons
                              name={
                                isSelected
                                  ? "radio-button-on"
                                  : "radio-button-off-outline"
                              }
                              size={13}
                              color={isSelected ? colors.surface : colors.muted}
                            />
                          </View>

                          <View style={styles.optionCopy}>
                            <Text style={styles.optionTitle}>{option.name}</Text>
                            <Text style={styles.optionSubtitle}>
                              {option.priceDelta > 0
                                ? `+ ${formatCurrency(option.priceDelta)}`
                                : "Included"}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              );
            })}

          </ScrollView>

          <View style={styles.footer}>
            <View style={styles.quantityWrap}>
              <Pressable
                style={styles.quantityButton}
                onPress={() => {
                  setQuantity((current) => Math.max(1, current - 1));
                }}
              >
                <Ionicons name="remove" size={16} color={colors.ink} />
              </Pressable>
              <Text style={styles.quantityText}>{quantity}</Text>
              <Pressable
                style={[styles.quantityButton, styles.quantityButtonPrimary]}
                onPress={() => {
                  setQuantity((current) => current + 1);
                }}
              >
                <Ionicons name="add" size={16} color={colors.surface} />
              </Pressable>
            </View>

            <Pressable
              disabled={missingRequired}
              style={[
                styles.submitButton,
                missingRequired && styles.submitButtonDisabled,
              ]}
              onPress={() => {
                onSubmit({
                  item,
                  quantity,
                  selectedAddOns,
                  selectedVariants,
                });
              }}
            >
              <Text style={styles.submitButtonText}>
                Add {formatCurrency(totalPrice)}
              </Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 70,
    backgroundColor: "rgba(20, 24, 37, 0.42)",
    justifyContent: "flex-end",
  },
  safeArea: {
    justifyContent: "flex-end",
  },
  sheet: {
    maxHeight: "86%",
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    backgroundColor: colors.shell,
    gap: spacing.md,
  },
  handle: {
    alignSelf: "center",
    width: 56,
    height: 5,
    borderRadius: radius.full,
    backgroundColor: "#F0D6C7",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  headerCopy: {
    flex: 1,
    gap: 2,
  },
  kicker: {
    ...typography.caption,
    color: colors.rose,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  title: {
    ...typography.title,
    color: colors.ink,
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  heroCard: {
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  heroImage: {
    width: 86,
    height: 86,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
  },
  heroCopy: {
    flex: 1,
    gap: 4,
  },
  heroTitle: {
    ...typography.label,
    color: colors.ink,
  },
  heroDescription: {
    ...typography.small,
    color: colors.muted,
  },
  heroPrice: {
    ...typography.label,
    color: colors.coral,
  },
  content: {
    gap: spacing.md,
    paddingBottom: spacing.sm,
  },
  groupCard: {
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    gap: spacing.sm,
    ...shadows.soft,
  },
  groupCardWarning: {
    borderWidth: 1,
    borderColor: "#FFD4C4",
  },
  groupHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  groupTitleWrap: {
    flex: 1,
    gap: 3,
  },
  groupTitle: {
    ...typography.label,
    color: colors.ink,
  },
  groupMeta: {
    ...typography.small,
    color: colors.muted,
  },
  requiredBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: "#FFE7DA",
  },
  requiredBadgeText: {
    ...typography.caption,
    color: colors.coral,
  },
  optionsList: {
    gap: spacing.sm,
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.shell,
  },
  optionCardSelected: {
    backgroundColor: "#FFF0E8",
  },
  optionCardDisabled: {
    opacity: 0.55,
  },
  optionIndicator: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  optionIndicatorSelected: {
    backgroundColor: colors.rose,
  },
  optionCopy: {
    flex: 1,
    gap: 2,
  },
  optionTitle: {
    ...typography.label,
    color: colors.ink,
  },
  optionSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  quantityWrap: {
    width: 116,
    height: 48,
    paddingHorizontal: 6,
    borderRadius: radius.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  quantityButton: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  quantityButtonPrimary: {
    backgroundColor: colors.rose,
  },
  quantityText: {
    ...typography.label,
    color: colors.ink,
    minWidth: 20,
    textAlign: "center",
  },
  submitButton: {
    flex: 1,
    minHeight: 50,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.rose,
    ...shadows.soft,
  },
  submitButtonDisabled: {
    backgroundColor: "#F6C8D8",
  },
  submitButtonText: {
    ...typography.label,
    color: colors.surface,
  },
});
