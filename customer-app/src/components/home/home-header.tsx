import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radius, spacing, typography } from "@/src/theme";

type HomeHeaderProps = {
  addressText: string;
  addressSubtext: string;
  cartItemCount: number;
  onPressLocation?: () => void;
  onPressCart?: () => void;
  onPressProfile?: () => void;
};

export function HomeHeader({
  addressText,
  addressSubtext,
  cartItemCount,
  onPressLocation,
  onPressCart,
  onPressProfile,
}: HomeHeaderProps) {
  return (
    <View style={styles.container}>
      <Pressable
        onPress={onPressLocation}
        style={({ pressed }) => [
          styles.addressBlock,
          pressed && onPressLocation ? styles.addressBlockPressed : null,
        ]}
      >
        <Text style={styles.addressLabel}>Delivery address</Text>
        <View style={styles.addressRow}>
          <Ionicons name="location" size={16} color={colors.coral} />
          <Text style={styles.addressValue} numberOfLines={1}>
            {addressText}
          </Text>
          <Ionicons name="chevron-down" size={16} color={colors.ink} />
        </View>
        <Text style={styles.addressSubtext} numberOfLines={1}>
          {addressSubtext}
        </Text>
      </Pressable>

      <View style={styles.actions}>
        <Pressable
          onPress={onPressCart}
          style={({ pressed }) => [
            styles.cartBadge,
            pressed && onPressCart ? styles.actionPressed : null,
          ]}
        >
          <Ionicons name="bag-handle-outline" size={18} color={colors.ink} />
          {cartItemCount > 0 ? (
            <View style={styles.cartCounter}>
              <Text style={styles.cartCounterText}>{cartItemCount}</Text>
            </View>
          ) : null}
        </Pressable>
        <Pressable
          onPress={onPressProfile}
          style={({ pressed }) => [
            styles.avatar,
            pressed && onPressProfile ? styles.actionPressed : null,
          ]}
        >
          <Text style={styles.avatarText}>AR</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md,
  },
  addressBlock: {
    flex: 1,
    gap: 3,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: "rgba(255,255,255,0.72)",
  },
  addressBlockPressed: {
    opacity: 0.84,
  },
  addressLabel: {
    ...typography.small,
    color: colors.muted,
    lineHeight: 14,
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    maxWidth: "100%",
  },
  addressValue: {
    ...typography.label,
    color: colors.ink,
    flex: 1,
    fontSize: 14,
    lineHeight: 18,
  },
  addressSubtext: {
    ...typography.small,
    color: colors.muted,
    paddingLeft: 22,
    lineHeight: 13,
    fontSize: 11,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  actionPressed: {
    opacity: 0.86,
    transform: [{ scale: 0.98 }],
  },
  cartBadge: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  cartCounter: {
    position: "absolute",
    top: 2,
    right: 2,
    minWidth: 18,
    height: 18,
    borderRadius: radius.full,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ink,
  },
  cartCounterText: {
    ...typography.caption,
    color: colors.surface,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.rose,
  },
  avatarText: {
    ...typography.small,
    color: colors.surface,
  },
});
