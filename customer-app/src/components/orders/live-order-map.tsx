import { Ionicons } from "@expo/vector-icons";
import { memo } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, radius, shadows, spacing, typography } from "@/src/theme";
import type { Coordinates, OrderStatus } from "@/src/types/models";

type LiveOrderMapProps = {
  customerLocation: Coordinates;
  restaurantLocation: Coordinates;
  status: OrderStatus;
  riderAccentColor: string;
  riderName: string;
  riderVehicleIcon?: "bicycle-outline" | "rocket-outline";
};

export const LiveOrderMap = memo(function LiveOrderMap({
  status,
  riderAccentColor,
  riderName,
  riderVehicleIcon = "bicycle-outline",
}: LiveOrderMapProps) {
  const isDelivered = status === "delivered";

  return (
    <View style={styles.card}>
      <View style={styles.glowWarm} />
      <View style={styles.glowCool} />

      <View style={styles.badge}>
        <Ionicons name="radio-outline" size={14} color={colors.coral} />
        <Text style={styles.badgeText}>Live location</Text>
      </View>

      <View style={styles.routeWrap}>
        <View style={styles.endpoint}>
          <Text style={styles.endpointLabel}>You</Text>
          <View style={styles.homePin}>
            <Ionicons name="home" size={14} color={colors.surface} />
          </View>
        </View>

        <View style={styles.pathColumn}>
          <View style={styles.pathDot} />
          <View style={styles.pathLine} />
          <View
            style={[
              styles.riderBubble,
              {
                backgroundColor: riderAccentColor,
              },
            ]}
          >
            <Ionicons name={riderVehicleIcon} size={16} color={colors.ink} />
            <Text style={styles.riderText}>{riderName}</Text>
          </View>
        </View>
      </View>

      <Text style={styles.helperText}>
        {isDelivered
          ? "This order already reached your location."
          : "Live tracking preview stays fully available on the native app."}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    minHeight: 220,
    borderRadius: radius.xxl,
    overflow: "hidden",
    padding: spacing.lg,
    backgroundColor: colors.surface,
    gap: spacing.lg,
    ...shadows.soft,
  },
  glowWarm: {
    position: "absolute",
    top: -20,
    right: -18,
    width: 110,
    height: 110,
    borderRadius: radius.full,
    backgroundColor: "rgba(255, 122, 89, 0.12)",
  },
  glowCool: {
    position: "absolute",
    bottom: -24,
    left: -16,
    width: 96,
    height: 96,
    borderRadius: radius.full,
    backgroundColor: "rgba(93, 139, 255, 0.12)",
  },
  badge: {
    alignSelf: "flex-start",
    minHeight: 34,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  badgeText: {
    ...typography.small,
    color: colors.ink,
  },
  routeWrap: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.lg,
  },
  endpoint: {
    alignItems: "center",
    gap: spacing.sm,
  },
  endpointLabel: {
    ...typography.caption,
    color: colors.ink,
  },
  homePin: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.rose,
  },
  pathColumn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  pathDot: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
    backgroundColor: colors.rose,
  },
  pathLine: {
    flex: 1,
    height: 2,
    backgroundColor: colors.border,
  },
  riderBubble: {
    minHeight: 38,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  riderText: {
    ...typography.caption,
    color: colors.ink,
  },
  helperText: {
    ...typography.body,
    color: colors.muted,
  },
});
