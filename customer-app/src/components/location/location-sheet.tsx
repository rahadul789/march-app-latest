import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CURRENT_LOCATION_ID, getAddressMetaLine } from "@/src/lib/location";
import { useLocationStore } from "@/src/store/location-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";
import type { Address } from "@/src/types/models";

type LocationSheetProps = {
  visible: boolean;
  onClose: () => void;
};

export function LocationSheet({ visible, onClose }: LocationSheetProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const currentAddress = useLocationStore((state) => state.currentAddress);
  const savedAddresses = useLocationStore((state) => state.savedAddresses);
  const activeAddressId = useLocationStore((state) => state.activeAddressId);
  const setActiveAddress = useLocationStore((state) => state.setActiveAddress);
  const activateCurrentLocation = useLocationStore(
    (state) => state.activateCurrentLocation,
  );

  function handleClose() {
    void Haptics.selectionAsync().catch(() => undefined);
    onClose();
  }

  function handleSelectCurrentLocation() {
    activateCurrentLocation();
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => undefined,
    );
    onClose();
  }

  function handleSelectSavedLocation(addressId: string) {
    setActiveAddress(addressId);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => undefined,
    );
    onClose();
  }

  function openMap(address: Address, source: "current" | "saved") {
    onClose();
    router.push({
      pathname: "/location-map",
      params: {
        addressId: address.id,
        label: address.label,
        addressLine: address.addressLine,
        area: address.area,
        landmark: address.landmark ?? "",
        latitude: String(address.location.latitude),
        longitude: String(address.location.longitude),
        source,
      },
    });
  }

  function handleAddNewPlace() {
    const launchAddress = activeAddressId === CURRENT_LOCATION_ID
      ? currentAddress
      : savedAddresses.find((item) => item.id === activeAddressId) ?? currentAddress;

    onClose();
    router.push({
      pathname: "/location-map",
      params: {
        addressId: "draft-new-place",
        label: "Saved place",
        addressLine: launchAddress.addressLine,
        area: launchAddress.area,
        landmark: "",
        latitude: String(launchAddress.location.latitude),
        longitude: String(launchAddress.location.longitude),
        source: "saved",
      },
    });
  }

  return (
    <Modal
      animationType="slide"
      visible={visible}
      transparent
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={handleClose} />

        <View
          style={[
            styles.sheet,
            {
              paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.sm,
            },
          ]}
        >
          <View style={styles.glowPeach} />
          <View style={styles.glowSky} />
          <View style={styles.handle} />

          <View style={styles.header}>
            <View style={styles.headerCopy}>
              <Text style={styles.headerEyebrow}>Delivery address</Text>
              <Text style={styles.headerTitle}>Choose where we should deliver</Text>
            </View>
            <Pressable style={styles.closeButton} onPress={handleClose}>
              <Ionicons name="close" size={18} color={colors.ink} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.contentScroll}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.section}>
              <View style={styles.sectionHeadingRow}>
                <Text style={styles.sectionTitle}>Current location</Text>
                <Pressable
                  style={styles.sectionAction}
                  onPress={() => openMap(currentAddress, "current")}
                >
                  <Ionicons name="map-outline" size={14} color={colors.coral} />
                  <Text style={styles.sectionActionText}>Open map</Text>
                </Pressable>
              </View>

              <LocationCard
                icon="locate"
                title={currentAddress.label}
                subtitle={currentAddress.addressLine}
                meta={getAddressMetaLine(currentAddress)}
                isActive={activeAddressId === CURRENT_LOCATION_ID}
                tone="warm"
                onPress={handleSelectCurrentLocation}
              />
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHeadingRow}>
                <Text style={styles.sectionTitle}>Saved places</Text>
                <Text style={styles.sectionMeta}>{savedAddresses.length}/3</Text>
              </View>

              {savedAddresses.length ? (
                <View style={styles.cardStack}>
                  {savedAddresses.map((address) => (
                    <LocationCard
                      key={address.id}
                      icon="bookmark-outline"
                      title={address.label}
                      subtitle={address.addressLine}
                      meta={getAddressMetaLine(address)}
                      isActive={activeAddressId === address.id}
                      tone="cool"
                      onPress={() => {
                        handleSelectSavedLocation(address.id);
                      }}
                      onPressEdit={() => {
                        openMap(address, "saved");
                      }}
                    />
                  ))}
                </View>
              ) : (
                <View style={styles.emptyCard}>
                  <View style={styles.emptyIconWrap}>
                    <Ionicons name="home-outline" size={18} color={colors.coral} />
                  </View>
                  <View style={styles.emptyCopy}>
                    <Text style={styles.emptyTitle}>No saved places yet</Text>
                    <Text style={styles.emptySubtitle}>
                      Save a place from the map so checkout stays fast later.
                    </Text>
                  </View>
                </View>
              )}
            </View>
          </ScrollView>

          {savedAddresses.length < 3 ? (
            <Pressable style={styles.mapButton} onPress={handleAddNewPlace}>
              <View style={styles.mapButtonIcon}>
                <Ionicons name="add-outline" size={20} color={colors.ink} />
              </View>
              <View style={styles.mapButtonCopy}>
                <Text style={styles.mapButtonTitle}>Save a new place from map</Text>
                <Text style={styles.mapButtonSubtitle}>
                  Pick the exact point first, then save it straight from the map.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.ink} />
            </Pressable>
          ) : (
            <View style={styles.limitCard}>
              <View style={styles.limitIconWrap}>
                <Ionicons name="bookmark-outline" size={18} color={colors.coral} />
              </View>
              <View style={styles.limitCopy}>
                <Text style={styles.limitTitle}>Saved place limit reached</Text>
                <Text style={styles.limitSubtitle}>
                  Edit or delete one of your saved places to add another.
                </Text>
              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

type LocationCardProps = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  meta: string;
  isActive: boolean;
  tone: "warm" | "cool";
  onPress: () => void;
  onPressEdit?: () => void;
};

function LocationCard({
  icon,
  title,
  subtitle,
  meta,
  isActive,
  tone,
  onPress,
  onPressEdit,
}: LocationCardProps) {
  const iconToneStyle = tone === "warm" ? styles.iconWarm : styles.iconCool;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.locationCard,
        isActive ? styles.locationCardActive : null,
        pressed ? styles.locationCardPressed : null,
      ]}
    >
      <View style={[styles.cardIcon, iconToneStyle]}>
        <Ionicons name={icon} size={18} color={colors.ink} />
      </View>

      <View style={styles.cardCopy}>
        <View style={styles.cardTitleRow}>
          <Text style={styles.cardTitle}>{title}</Text>
          {isActive ? (
            <View style={styles.activePill}>
              <Text style={styles.activePillText}>Active</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.cardSubtitle}>{subtitle}</Text>
        <Text style={styles.cardMeta}>{meta}</Text>
      </View>

      <View style={styles.cardActions}>
        {onPressEdit ? (
          <Pressable
            style={styles.editButton}
            onPress={(event) => {
              event.stopPropagation();
              onPressEdit();
            }}
          >
            <Ionicons name="create-outline" size={16} color={colors.ink} />
          </Pressable>
        ) : null}

        {!isActive ? (
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(31,36,48,0.28)",
  },
  sheet: {
    maxHeight: "78%",
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    backgroundColor: "#FFF8F3",
    overflow: "hidden",
  },
  glowPeach: {
    position: "absolute",
    top: -30,
    right: -20,
    width: 180,
    height: 180,
    borderRadius: radius.full,
    backgroundColor: "#FFD6A8",
    opacity: 0.65,
  },
  glowSky: {
    position: "absolute",
    top: 40,
    left: -60,
    width: 160,
    height: 160,
    borderRadius: radius.full,
    backgroundColor: "#C8D7FF",
    opacity: 0.52,
  },
  handle: {
    alignSelf: "center",
    width: 52,
    height: 5,
    borderRadius: radius.full,
    backgroundColor: "#E7D2C3",
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  headerCopy: {
    flex: 1,
    gap: 4,
  },
  headerEyebrow: {
    ...typography.caption,
    color: colors.warning,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  headerTitle: {
    ...typography.title,
    color: colors.ink,
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.9)",
  },
  contentScroll: {
    flexGrow: 0,
  },
  content: {
    gap: spacing.lg,
    paddingBottom: spacing.md,
  },
  section: {
    gap: spacing.sm,
  },
  sectionHeadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.label,
    color: colors.ink,
  },
  sectionMeta: {
    ...typography.small,
    color: colors.muted,
  },
  sectionAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,0.88)",
  },
  sectionActionText: {
    ...typography.caption,
    color: colors.coral,
  },
  cardStack: {
    gap: spacing.sm,
  },
  locationCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: "rgba(255,255,255,0.92)",
    borderWidth: 1,
    borderColor: "rgba(243,221,204,0.9)",
    ...shadows.soft,
  },
  locationCardActive: {
    borderColor: colors.rose,
    backgroundColor: "#FFF2F7",
    ...shadows.card,
  },
  locationCardPressed: {
    opacity: 0.88,
  },
  cardIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  iconWarm: {
    backgroundColor: "#FFF0E4",
  },
  iconCool: {
    backgroundColor: "#EEF3FF",
  },
  cardCopy: {
    flex: 1,
    gap: 2,
  },
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    justifyContent: "space-between",
  },
  cardTitle: {
    ...typography.label,
    color: colors.ink,
    flex: 1,
    fontSize: 13,
    lineHeight: 17,
  },
  activePill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
  },
  activePillText: {
    ...typography.caption,
    color: colors.rose,
  },
  cardSubtitle: {
    ...typography.body,
    color: colors.ink,
    fontSize: 13,
    lineHeight: 18,
  },
  cardMeta: {
    ...typography.small,
    color: colors.muted,
    lineHeight: 15,
  },
  cardActions: {
    alignItems: "center",
    gap: spacing.sm,
    paddingTop: 2,
  },
  editButton: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  emptyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: "rgba(255,255,255,0.84)",
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyIconWrap: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF0E4",
  },
  emptyCopy: {
    flex: 1,
    gap: 2,
  },
  emptyTitle: {
    ...typography.label,
    color: colors.ink,
  },
  emptySubtitle: {
    ...typography.small,
    color: colors.muted,
    lineHeight: 16,
  },
  mapButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: "#EAF0FF",
    marginTop: spacing.sm,
    ...shadows.soft,
  },
  mapButtonIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  mapButtonCopy: {
    flex: 1,
    gap: 2,
  },
  mapButtonTitle: {
    ...typography.label,
    color: colors.ink,
    fontSize: 13,
    lineHeight: 17,
  },
  mapButtonSubtitle: {
    ...typography.small,
    color: colors.muted,
    lineHeight: 14,
  },
  limitCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: "rgba(255,255,255,0.92)",
    ...shadows.soft,
  },
  limitIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF0E8",
  },
  limitCopy: {
    flex: 1,
    gap: 2,
  },
  limitTitle: {
    ...typography.label,
    color: colors.ink,
    fontSize: 13,
  },
  limitSubtitle: {
    ...typography.small,
    color: colors.muted,
    lineHeight: 14,
  },
});
