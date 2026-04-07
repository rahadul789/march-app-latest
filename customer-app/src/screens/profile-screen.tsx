import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useFavoritesStore } from "@/src/store/favorites-store";
import { useAuthStore } from "@/src/store/auth-store";
import { useLocationStore } from "@/src/store/location-store";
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

export function ProfileScreen() {
  const savedAddresses = useLocationStore((state) => state.savedAddresses);
  const currentAddress = useLocationStore((state) => state.currentAddress);
  const favoriteCount = useFavoritesStore(
    (state) => state.favoriteRestaurantIds.length,
  );
  const signOut = useAuthStore((state) => state.signOut);
  const preferredPaymentMethod = useProfileStore(
    (state) => state.preferredPaymentMethod,
  );
  const firstName = useProfileStore((state) => state.firstName);
  const lastName = useProfileStore((state) => state.lastName);
  const email = useProfileStore((state) => state.email);
  const language = useProfileStore((state) => state.language);
  const orderUpdatesEnabled = useProfileStore(
    (state) => state.orderUpdatesEnabled,
  );
  const promoAlertsEnabled = useProfileStore(
    (state) => state.promoAlertsEnabled,
  );

  const preferredPayment = paymentOptions.find(
    (option) => option.id === preferredPaymentMethod,
  );
  const activeAlertCount =
    Number(orderUpdatesEnabled) + Number(promoAlertsEnabled);
  const displayName =
    [firstName, lastName].filter(Boolean).join(" ").trim() || "Phone account";
  const avatarLetters = getProfileInitials(firstName, lastName, email);
  const personalInfoMeta = email || "Add your name and email";

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.hero}>
          <View style={styles.heroGlowPrimary} />
          <View style={styles.heroGlowSecondary} />

          <View style={styles.heroTopRow}>
            <Text style={styles.kicker}>Profile</Text>
            <Pressable
              style={styles.heroGhostButton}
              onPress={() => {
                router.push("/support");
              }}
            >
              <Ionicons
                name="help-circle-outline"
                size={16}
                color={colors.ink}
              />
              <Text style={styles.heroGhostButtonText}>Help</Text>
            </Pressable>
          </View>

          <View style={styles.identityCard}>
            <View
              style={[
                styles.avatar,
                {
                  backgroundColor: "#FF8DB1",
                },
              ]}
            >
              <Text style={styles.avatarText}>{avatarLetters}</Text>
            </View>

            <View style={styles.identityCopy}>
              <Text style={styles.name}>{displayName}</Text>
              <Text style={styles.subtitle}>
                Keep your delivery spots, payments, and updates in one clean
                place.
              </Text>

              <View style={styles.heroPillRow}>
                <InfoPill
                  icon="location-outline"
                  text={currentAddress.label}
                />
                <InfoPill
                  icon="wallet-outline"
                  text={preferredPayment?.title ?? "COD"}
                />
              </View>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Overview"
            subtitle="Quick controls for the things you use most"
          />

          <View style={styles.overviewGrid}>
            <OverviewCard
              icon="location-outline"
              label="Locations"
              value={`${savedAddresses.length + 1}`}
              caption="Saved places"
            />
            <OverviewCard
              icon="wallet-outline"
              label="Payment"
              value={preferredPayment?.id === "bkash" ? "bKash" : "COD"}
              caption="Preferred"
            />
            <OverviewCard
              icon="notifications-outline"
              label="Alerts"
              value={`${activeAlertCount}`}
              caption="Turned on"
            />
            <OverviewCard
              icon="heart-outline"
              label="Favorites"
              value={`${favoriteCount}`}
              caption="Restaurants"
            />
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Preferences"
            subtitle="Open a section to manage its full details"
          />

          <View style={styles.cardStack}>
            <ProfileNavCard
              icon="person-outline"
              tint="#FFE7F1"
              title="Personal info"
              subtitle={displayName}
              meta={personalInfoMeta}
              onPress={() => {
                router.push("/personal-info");
              }}
            />
            <ProfileNavCard
              icon="navigate-outline"
              tint="#FFF0E8"
              title="Locations"
              subtitle={currentAddress.addressLine}
              meta={`${savedAddresses.length} saved places`}
              onPress={() => {
                router.push("/location-picker");
              }}
            />
            <ProfileNavCard
              icon="wallet-outline"
              tint="#FFE7F1"
              title="Payment preference"
              subtitle={preferredPayment?.title ?? "Choose a default payment"}
              meta="Open to manage payment details"
              onPress={() => {
                router.push("/payment-preferences");
              }}
            />
            <ProfileNavCard
              icon="options-outline"
              tint="#EAF2FF"
              title="Alert preferences"
              subtitle={`${activeAlertCount} alerts turned on`}
              meta="Manage order and promo notifications"
              onPress={() => {
                router.push("/alert-preferences");
              }}
            />
            <ProfileNavCard
              icon="language-outline"
              tint="#EEF8F2"
              title="Language"
              subtitle={language}
              meta="Choose your app language preference"
              onPress={() => {
                router.push("/language-preferences");
              }}
            />
            <ProfileNavCard
              icon="notifications-outline"
              tint="#EEF5FF"
              title="Notifications center"
              subtitle="See your latest order and promo updates"
              meta="Open your notification feed"
              onPress={() => {
                router.push("/notifications");
              }}
            />
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Quick actions"
            subtitle="Useful shortcuts around your account"
          />

          <View style={styles.quickGrid}>
            <QuickActionCard
              icon="receipt-outline"
              title="Your orders"
              subtitle="Track or reorder fast"
              onPress={() => {
                router.push("/(tabs)/orders");
              }}
            />
            <QuickActionCard
              icon="heart-outline"
              title="Favorites"
              subtitle="See your liked restaurants"
              onPress={() => {
                router.push("/saved");
              }}
            />
            <QuickActionCard
              icon="notifications-outline"
              title="Notifications"
              subtitle="Order updates and promo drops"
              onPress={() => {
                router.push("/notifications");
              }}
            />
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Help center"
            subtitle="Delivery, payment, and refund help in one place"
          />

          <View style={styles.cardStack}>
            <ProfileNavCard
              icon="chatbubble-ellipses-outline"
              tint="#FFE9F1"
              title="Open help center"
              subtitle="Live chat, email support, FAQs, and order help"
              meta="Open support"
              onPress={() => {
                router.push("/support");
              }}
            />
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Account"
            subtitle="Sign out when you want to return to guest mode"
          />

          <View style={styles.cardStack}>
            <Pressable
              style={styles.logoutCard}
              onPress={() => {
                signOut();
                router.replace("/");
              }}
            >
              <View style={styles.logoutIconWrap}>
                <Ionicons
                  name="log-out-outline"
                  size={18}
                  color={colors.coral}
                />
              </View>
              <View style={styles.logoutCopy}>
                <Text style={styles.logoutTitle}>Log out</Text>
                <Text style={styles.logoutSubtitle}>
                  You can still browse restaurants, menus, and your cart as a
                  guest.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function getProfileInitials(
  firstName: string,
  lastName: string,
  email: string,
) {
  const direct = `${firstName.trim().charAt(0)}${lastName.trim().charAt(0)}`
    .trim()
    .toUpperCase();

  if (direct) {
    return direct;
  }

  if (email.trim()) {
    return email.trim().slice(0, 2).toUpperCase();
  }

  return "PA";
}

function InfoPill({
  icon,
  text,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
}) {
  return (
    <View style={styles.infoPill}>
      <Ionicons name={icon} size={14} color={colors.ink} />
      <Text style={styles.infoPillText} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onPressAction,
}: {
  title: string;
  subtitle: string;
  actionLabel?: string;
  onPressAction?: () => void;
}) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionCopy}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.sectionSubtitle}>{subtitle}</Text>
      </View>
      {actionLabel && onPressAction ? (
        <Pressable style={styles.headerAction} onPress={onPressAction}>
          <Text style={styles.headerActionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function QuickActionCard({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress?: () => void;
}) {
  return (
    <Pressable style={styles.quickCard} onPress={onPress}>
      <View style={styles.quickIconWrap}>
        <Ionicons name={icon} size={20} color={colors.ink} />
      </View>
      <View style={styles.quickCopy}>
        <Text style={styles.quickTitle}>{title}</Text>
        <Text style={styles.quickSubtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

function OverviewCard({
  icon,
  label,
  value,
  caption,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  caption: string;
}) {
  return (
    <View style={styles.overviewCard}>
      <View style={styles.overviewIconWrap}>
        <Ionicons name={icon} size={18} color={colors.ink} />
      </View>
      <Text style={styles.overviewValue}>{value}</Text>
      <Text style={styles.overviewLabel}>{label}</Text>
      <Text style={styles.overviewCaption}>{caption}</Text>
    </View>
  );
}

function ProfileNavCard({
  icon,
  tint,
  title,
  subtitle,
  meta,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  tint: string;
  title: string;
  subtitle: string;
  meta: string;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.navCard} onPress={onPress}>
      <View style={[styles.navIconWrap, { backgroundColor: tint }]}>
        <Ionicons name={icon} size={18} color={colors.ink} />
      </View>
      <View style={styles.navCopy}>
        <Text style={styles.navTitle}>{title}</Text>
        <Text style={styles.navSubtitle} numberOfLines={1}>
          {subtitle}
        </Text>
        <Text style={styles.navMeta}>{meta}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.shell,
  },
  content: {
    paddingBottom: spacing.xxxl,
    gap: spacing.xl,
  },
  hero: {
    overflow: "hidden",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
    backgroundColor: "#FFF0E3",
    borderBottomLeftRadius: radius.hero,
    borderBottomRightRadius: radius.hero,
    gap: spacing.lg,
  },
  heroGlowPrimary: {
    position: "absolute",
    top: -54,
    right: -28,
    width: 170,
    height: 170,
    borderRadius: radius.full,
    backgroundColor: "#FFD894",
  },
  heroGlowSecondary: {
    position: "absolute",
    bottom: -62,
    left: -40,
    width: 160,
    height: 160,
    borderRadius: radius.full,
    backgroundColor: "#FFC0D4",
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  kicker: {
    ...typography.caption,
    color: colors.coral,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  heroGhostButton: {
    minHeight: 34,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    backgroundColor: "rgba(255,255,255,0.82)",
  },
  heroGhostButtonText: {
    ...typography.caption,
    color: colors.ink,
  },
  identityCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xxl,
    backgroundColor: "rgba(255,255,255,0.84)",
    ...shadows.soft,
  },
  avatar: {
    width: 74,
    height: 74,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.card,
  },
  avatarText: {
    ...typography.title,
    color: colors.surface,
  },
  identityCopy: {
    flex: 1,
    gap: 4,
  },
  name: {
    ...typography.display,
    color: colors.ink,
  },
  subtitle: {
    ...typography.body,
    color: colors.muted,
  },
  heroPillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  infoPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
  },
  infoPillText: {
    ...typography.caption,
    color: colors.ink,
    maxWidth: 176,
  },
  section: {
    gap: spacing.md,
  },
  sectionHeader: {
    paddingHorizontal: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  sectionCopy: {
    flex: 1,
    gap: 2,
  },
  sectionTitle: {
    ...typography.title,
    color: colors.ink,
  },
  sectionSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  headerAction: {
    minHeight: 36,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  headerActionText: {
    ...typography.caption,
    color: colors.coral,
  },
  cardStack: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  overviewGrid: {
    paddingHorizontal: spacing.lg,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  overviewCard: {
    width: "47%",
    minHeight: 132,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    gap: 4,
    ...shadows.soft,
  },
  overviewIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  overviewValue: {
    ...typography.title,
    color: colors.ink,
  },
  overviewLabel: {
    ...typography.label,
    color: colors.ink,
  },
  overviewCaption: {
    ...typography.small,
    color: colors.muted,
  },
  navCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  navIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  navCopy: {
    flex: 1,
    gap: 2,
  },
  navTitle: {
    ...typography.label,
    color: colors.ink,
  },
  navSubtitle: {
    ...typography.body,
    color: colors.ink,
  },
  navMeta: {
    ...typography.small,
    color: colors.muted,
  },
  quickGrid: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  quickCard: {
    width: "100%",
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    gap: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    ...shadows.soft,
  },
  quickIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  quickCopy: {
    flex: 1,
    gap: 2,
  },
  quickTitle: {
    ...typography.label,
    color: colors.ink,
  },
  quickSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  logoutCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  logoutIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF1E8",
  },
  logoutCopy: {
    flex: 1,
    gap: 2,
  },
  logoutTitle: {
    ...typography.label,
    color: colors.ink,
  },
  logoutSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
});
