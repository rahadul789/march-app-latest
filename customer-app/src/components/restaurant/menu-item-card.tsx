import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { formatCurrency } from "@/src/lib/format";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";
import type { MenuItem } from "@/src/types/models";

type MenuItemCardProps = {
  item: MenuItem;
  isRestaurantOpen: boolean;
  quantity: number;
  onPressIncrease: (item: MenuItem) => void;
  onPressDecrease: (item: MenuItem) => void;
  onPressCard?: (item: MenuItem) => void;
};

export const MenuItemCard = memo(function MenuItemCard({
  item,
  isRestaurantOpen,
  quantity,
  onPressIncrease,
  onPressDecrease,
  onPressCard,
}: MenuItemCardProps) {
  const effectivePrice = item.discountedPrice ?? item.basePrice;
  const hasDiscount =
    typeof item.discountedPrice === "number" &&
    item.discountedPrice < item.basePrice;
  const isDisabled = !isRestaurantOpen || !item.isAvailable;
  const isCustomizable =
    item.addOnGroupIds.length > 0 || item.variantGroupIds.length > 0;
  const shouldAllowCardPress = Boolean(onPressCard) && isCustomizable && !isDisabled;

  return (
    <Pressable
      disabled={!shouldAllowCardPress}
      onPress={() => {
        onPressCard?.(item);
      }}
      style={[styles.card, isDisabled && styles.cardMuted]}
    >
      <View style={styles.copyBlock}>
        <View style={styles.badgesRow}>
          {item.isPopular ? (
            <View style={[styles.metaBadge, styles.metaBadgePopular]}>
              <Ionicons name="flame" size={12} color={colors.coral} />
              <Text style={[styles.metaBadgeText, styles.metaBadgeTextPopular]}>
                Popular
              </Text>
            </View>
          ) : null}
          {item.isVeg ? (
            <View style={[styles.metaBadge, styles.metaBadgeVeg]}>
              <Text style={[styles.metaBadgeText, styles.metaBadgeTextVeg]}>Veg</Text>
            </View>
          ) : null}
          {item.addOnGroupIds.length ? (
            <View style={styles.metaBadge}>
              <Text style={styles.metaBadgeText}>Customizable</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.titleBlock}>
          <Text numberOfLines={1} style={styles.title}>
            {item.name}
          </Text>
          <Text numberOfLines={2} style={styles.description}>
            {item.description}
          </Text>
        </View>

        <View style={styles.priceWrap}>
          <Text style={styles.price}>
            {isCustomizable
              ? `Starts from ${formatCurrency(effectivePrice)}`
              : formatCurrency(effectivePrice)}
          </Text>
          {hasDiscount ? (
            <Text style={styles.oldPrice}>{formatCurrency(item.basePrice)}</Text>
          ) : null}
        </View>
      </View>

      <View style={styles.mediaColumn}>
        <Image
          source={item.image}
          style={styles.image}
          contentFit="cover"
          transition={150}
          cachePolicy="memory-disk"
        />

        {quantity > 0 ? (
          <View style={styles.quantityControl}>
            <Pressable
              disabled={isDisabled}
              onPress={() => {
                onPressDecrease(item);
              }}
              style={[
                styles.iconButton,
                isDisabled && styles.iconButtonDisabled,
              ]}
            >
              <Ionicons
                name={quantity === 1 ? "trash-outline" : "remove"}
                size={15}
                color={isDisabled ? colors.muted : colors.ink}
              />
            </Pressable>

            <Text style={styles.quantityText}>{quantity}</Text>

            <Pressable
              disabled={isDisabled}
              onPress={() => {
                onPressIncrease(item);
              }}
              style={[
                styles.iconButton,
                styles.iconButtonPrimary,
                isDisabled && styles.iconButtonDisabled,
              ]}
            >
              <Ionicons
                name="add"
                size={15}
                color={isDisabled ? colors.muted : colors.surface}
              />
            </Pressable>
          </View>
        ) : (
          <Pressable
            disabled={isDisabled}
            onPress={() => {
              onPressIncrease(item);
            }}
            style={[
              styles.singleAddButton,
              isDisabled && styles.singleAddButtonDisabled,
            ]}
          >
            <Ionicons
              name={isDisabled ? "close" : "add"}
              size={16}
              color={isDisabled ? colors.muted : colors.surface}
            />
          </Pressable>
        )}
      </View>
    </Pressable>
  );
},
(prevProps, nextProps) =>
  prevProps.item === nextProps.item &&
  prevProps.quantity === nextProps.quantity &&
  prevProps.isRestaurantOpen === nextProps.isRestaurantOpen);

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  cardMuted: {
    opacity: 0.72,
  },
  copyBlock: {
    flex: 1,
    gap: spacing.sm,
  },
  badgesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  metaBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
  },
  metaBadgeVeg: {
    backgroundColor: "#EBFBF4",
  },
  metaBadgePopular: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FFF0E5",
  },
  metaBadgeText: {
    ...typography.caption,
    color: colors.ink,
  },
  metaBadgeTextPopular: {
    color: colors.coral,
  },
  metaBadgeTextVeg: {
    color: colors.success,
  },
  titleBlock: {
    gap: 4,
  },
  title: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: "800",
    color: colors.ink,
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
    color: colors.muted,
  },
  priceWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    flexWrap: "wrap",
  },
  price: {
    ...typography.label,
    color: colors.ink,
  },
  oldPrice: {
    ...typography.small,
    color: colors.muted,
    textDecorationLine: "line-through",
  },
  mediaColumn: {
    width: 96,
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  image: {
    width: 96,
    height: 88,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
  },
  singleAddButton: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.rose,
  },
  singleAddButtonDisabled: {
    backgroundColor: colors.surfaceMuted,
  },
  quantityControl: {
    minWidth: 96,
    height: 36,
    borderRadius: radius.full,
    paddingHorizontal: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFF1E8",
  },
  iconButton: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  iconButtonPrimary: {
    backgroundColor: colors.rose,
  },
  iconButtonDisabled: {
    backgroundColor: colors.surfaceMuted,
  },
  quantityText: {
    ...typography.label,
    color: colors.ink,
    minWidth: 20,
    textAlign: "center",
  },
});
