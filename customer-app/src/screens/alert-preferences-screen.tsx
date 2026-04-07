import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { requestAndSyncPushNotifications } from "@/src/lib/push-registration-actions";
import { useProfileStore } from "@/src/store/profile-store";
import { usePushRegistrationStore } from "@/src/store/push-registration-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";

export function AlertPreferencesScreen() {
  const orderUpdatesEnabled = useProfileStore(
    (state) => state.orderUpdatesEnabled,
  );
  const promoAlertsEnabled = useProfileStore((state) => state.promoAlertsEnabled);
  const toggleOrderUpdates = useProfileStore((state) => state.toggleOrderUpdates);
  const togglePromoAlerts = useProfileStore((state) => state.togglePromoAlerts);
  const permissionStatus = usePushRegistrationStore(
    (state) => state.permissionStatus,
  );
  const canAskAgain = usePushRegistrationStore((state) => state.canAskAgain);
  const lastError = usePushRegistrationStore((state) => state.lastError);
  const lastRegisteredAt = usePushRegistrationStore(
    (state) => state.lastRegisteredAt,
  );
  const [isRequestingPushAccess, setIsRequestingPushAccess] = useState(false);

  const permissionState =
    permissionStatus === "granted"
      ? {
          title: "Push access is on",
          subtitle: lastRegisteredAt
            ? `This device was last prepared for notification sync on ${formatRegisteredAt(
                lastRegisteredAt,
              )}.`
            : "This device is ready for order updates and promo alerts.",
          actionLabel: "Ready",
          actionKind: "ready" as const,
          accentColor: colors.success,
          backgroundColor: "#E8F7EF",
        }
      : permissionStatus === "denied" && !canAskAgain
        ? {
            title: "Push access is blocked",
            subtitle:
              lastError ??
              "Open device settings to allow delivery updates and promos on this device again.",
            actionLabel: "Open settings",
            actionKind: "settings" as const,
            accentColor: colors.warning,
            backgroundColor: "#FFF4E8",
          }
        : {
            title: "Push access is not enabled yet",
            subtitle:
              "Turn it on to receive rider pickup, live tracking, and offer alerts even when the app is closed.",
            actionLabel: "Enable push",
            actionKind: "enable" as const,
            accentColor: colors.coral,
            backgroundColor: "#FFF1E8",
          };

  async function handlePushPermissionAction() {
    if (permissionState.actionKind === "settings") {
      await Linking.openSettings();
      return;
    }

    if (permissionState.actionKind === "ready") {
      return;
    }

    setIsRequestingPushAccess(true);

    try {
      const result = await requestAndSyncPushNotifications();

      if (!result.ok && result.permissionStatus === "denied" && !result.canAskAgain) {
        await Linking.openSettings();
      }
    } finally {
      setIsRequestingPushAccess(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={20} color={colors.ink} />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.kicker}>Alerts</Text>
            <Text style={styles.title}>Choose what you want to hear about</Text>
            <Text style={styles.subtitle}>
              Keep only the updates that feel useful to you.
            </Text>
          </View>
        </View>

        <View style={styles.cardStack}>
          <SettingSwitchRow
            title="Order updates"
            subtitle="Rider progress, handoff, and delivery updates"
            value={orderUpdatesEnabled}
            onValueChange={toggleOrderUpdates}
          />
          <SettingSwitchRow
            title="Promo alerts"
            subtitle="Threshold offers and new restaurant deals"
            value={promoAlertsEnabled}
            onValueChange={togglePromoAlerts}
          />
        </View>

        <View
          style={[
            styles.permissionCard,
            { backgroundColor: permissionState.backgroundColor },
          ]}
        >
          <View
            style={[
              styles.permissionIconWrap,
              { backgroundColor: permissionStatus === "granted" ? "#D8F2E4" : colors.surface },
            ]}
          >
            <Ionicons
              name={
                permissionStatus === "granted"
                  ? "notifications"
                  : permissionState.actionKind === "settings"
                    ? "settings-outline"
                    : "notifications-outline"
              }
              size={18}
              color={permissionState.accentColor}
            />
          </View>
          <View style={styles.permissionCopy}>
            <Text style={styles.permissionTitle}>{permissionState.title}</Text>
            <Text style={styles.permissionSubtitle}>{permissionState.subtitle}</Text>
          </View>
          <Pressable
            style={[
              styles.permissionButton,
              permissionState.actionKind === "ready" && styles.permissionButtonReady,
            ]}
            onPress={() => {
              void handlePushPermissionAction();
            }}
            disabled={isRequestingPushAccess || permissionState.actionKind === "ready"}
          >
            {isRequestingPushAccess ? (
              <ActivityIndicator size="small" color={colors.surface} />
            ) : (
              <Text
                style={[
                  styles.permissionButtonText,
                  permissionState.actionKind === "ready" &&
                    styles.permissionButtonTextReady,
                ]}
              >
                {permissionState.actionLabel}
              </Text>
            )}
          </Pressable>
        </View>

        <Pressable
          style={styles.notificationLink}
          onPress={() => {
            router.push("/notifications");
          }}
        >
          <View style={styles.notificationIconWrap}>
            <Ionicons name="notifications-outline" size={18} color={colors.ink} />
          </View>
          <View style={styles.notificationCopy}>
            <Text style={styles.notificationTitle}>Open notifications center</Text>
            <Text style={styles.notificationSubtitle}>
              See the latest order and promo updates in one feed.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function SettingSwitchRow({
  title,
  subtitle,
  value,
  onValueChange,
}: {
  title: string;
  subtitle: string;
  value: boolean;
  onValueChange: () => void;
}) {
  return (
    <View style={styles.settingRow}>
      <View style={styles.settingCopy}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingSubtitle}>{subtitle}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        thumbColor={colors.surface}
        trackColor={{ false: "#D8D8DF", true: colors.rose }}
      />
    </View>
  );
}

function formatRegisteredAt(value: string) {
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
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
    color: colors.coral,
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
  settingRow: {
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    ...shadows.soft,
  },
  settingCopy: {
    flex: 1,
    gap: 2,
  },
  settingTitle: {
    ...typography.label,
    color: colors.ink,
  },
  settingSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  permissionCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.xl,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    ...shadows.soft,
  },
  permissionIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  permissionCopy: {
    flex: 1,
    gap: 2,
  },
  permissionTitle: {
    ...typography.label,
    color: colors.ink,
  },
  permissionSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  permissionButton: {
    minHeight: 38,
    minWidth: 96,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ink,
  },
  permissionButtonReady: {
    backgroundColor: "#D8F2E4",
  },
  permissionButtonText: {
    ...typography.caption,
    color: colors.surface,
  },
  permissionButtonTextReady: {
    color: colors.success,
  },
  notificationLink: {
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    ...shadows.soft,
  },
  notificationIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EEF5FF",
  },
  notificationCopy: {
    flex: 1,
    gap: 2,
  },
  notificationTitle: {
    ...typography.label,
    color: colors.ink,
  },
  notificationSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
});
