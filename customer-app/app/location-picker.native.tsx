import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { CURRENT_LOCATION_ID, getAddressMetaLine } from "@/src/lib/location";
import { useLocationStore } from "@/src/store/location-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";
import type { Address } from "@/src/types/models";

export default function LocationPickerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const currentAddress = useLocationStore((state) => state.currentAddress);
  const savedAddresses = useLocationStore((state) => state.savedAddresses);
  const activeAddressId = useLocationStore((state) => state.activeAddressId);
  const activateCurrentLocation = useLocationStore(
    (state) => state.activateCurrentLocation,
  );
  const setActiveAddress = useLocationStore((state) => state.setActiveAddress);
  const deleteSavedAddress = useLocationStore((state) => state.deleteSavedAddress);

  const [pendingDeleteAddress, setPendingDeleteAddress] = useState<Address | null>(null);

  function openMapForAddress(address: Address, source: "current" | "saved") {
    router.push({
      pathname: "/location-map",
      params: {
        addressId: address.id,
        label: address.label,
        addressLine: address.addressLine,
        area: address.area,
        landmark: address.landmark ?? "",
        latitude: `${address.location.latitude}`,
        longitude: `${address.location.longitude}`,
        source,
      },
    });
  }

  function handleAddNewPlace() {
    const launchAddress =
      activeAddressId === CURRENT_LOCATION_ID
        ? currentAddress
        : savedAddresses.find((address) => address.id === activeAddressId) ??
          currentAddress;

    router.push({
      pathname: "/location-map",
      params: {
        addressId: "draft-new-place",
        label: "Saved place",
        addressLine: launchAddress.addressLine,
        area: launchAddress.area,
        landmark: "",
        latitude: `${launchAddress.location.latitude}`,
        longitude: `${launchAddress.location.longitude}`,
        source: "saved",
      },
    });
  }

  function confirmDeleteSavedLocation() {
    if (!pendingDeleteAddress) {
      return;
    }

    deleteSavedAddress(pendingDeleteAddress.id);
    setPendingDeleteAddress(null);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar style="dark" backgroundColor={colors.shell} />

      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color={colors.ink} />
        </Pressable>

        <View style={styles.headerCopy}>
          <Text style={styles.headerTitle}>Manage delivery locations</Text>
          <Text style={styles.headerSubtitle}>
            Switch addresses fast, or fine-tune any place from the map.
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.xl,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.section}>
          <View style={styles.sectionHeadingRow}>
            <Text style={styles.sectionTitle}>Current location</Text>
            <Pressable
              style={styles.sectionAction}
              onPress={() => openMapForAddress(currentAddress, "current")}
            >
              <Ionicons name="map-outline" size={14} color={colors.coral} />
              <Text style={styles.sectionActionText}>Choose from map</Text>
            </Pressable>
          </View>

          <LocationOptionCard
            icon="locate"
            title={currentAddress.label}
            subtitle={currentAddress.addressLine}
            meta={getAddressMetaLine(currentAddress)}
            isActive={activeAddressId === CURRENT_LOCATION_ID}
            onPress={() => {
              activateCurrentLocation();
              router.back();
            }}
          />
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeadingRow}>
            <Text style={styles.sectionTitle}>Saved locations</Text>
            <Text style={styles.sectionMeta}>{savedAddresses.length}/3</Text>
          </View>

          {savedAddresses.length ? (
            <View style={styles.optionList}>
              {savedAddresses.map((address) => (
                <LocationOptionCard
                  key={address.id}
                  icon="bookmark-outline"
                  title={address.label}
                  subtitle={address.addressLine}
                  meta={getAddressMetaLine(address)}
                  isActive={activeAddressId === address.id}
                  onPress={() => {
                    setActiveAddress(address.id);
                    router.back();
                  }}
                  onPressEdit={() => {
                    openMapForAddress(address, "saved");
                  }}
                  onPressDelete={() => {
                    setPendingDeleteAddress(address);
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
                  Save another location from the map for quicker checkout later.
                </Text>
              </View>
            </View>
          )}
        </View>

        {savedAddresses.length < 3 ? (
          <Pressable style={styles.mapButton} onPress={handleAddNewPlace}>
            <View style={styles.mapButtonIcon}>
              <Ionicons name="add-outline" size={22} color={colors.ink} />
            </View>
            <View style={styles.mapButtonCopy}>
              <Text style={styles.mapButtonTitle}>Add new place</Text>
              <Text style={styles.mapButtonSubtitle}>
                Pick the exact point on the map, then save it with optional address details.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.ink} />
          </Pressable>
        ) : (
          <View style={styles.limitCard}>
            <View style={styles.limitIconWrap}>
              <Ionicons name="bookmark-outline" size={18} color={colors.coral} />
            </View>
            <View style={styles.limitCopy}>
              <Text style={styles.limitTitle}>Saved place limit reached</Text>
              <Text style={styles.limitSubtitle}>
                You can keep up to 3 saved places. Edit or delete one to add another.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      <Modal
        transparent
        visible={!!pendingDeleteAddress}
        animationType="fade"
        onRequestClose={() => {
          setPendingDeleteAddress(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => {
              setPendingDeleteAddress(null);
            }}
          />
          <View
            style={[
              styles.modalCard,
              { marginBottom: Math.max(insets.bottom, spacing.lg) },
            ]}
          >
            <View style={styles.modalIconWrap}>
              <Ionicons name="trash-outline" size={18} color={colors.coral} />
            </View>
            <Text style={styles.modalTitle}>Delete saved place?</Text>
            <Text style={styles.modalSubtitle}>
              {pendingDeleteAddress?.label} will be removed from your saved addresses.
            </Text>
            <View style={styles.modalActions}>
              <Pressable
                style={styles.modalGhostButton}
                onPress={() => {
                  setPendingDeleteAddress(null);
                }}
              >
                <Text style={styles.modalGhostButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.modalDeleteButton}
                onPress={confirmDeleteSavedLocation}
              >
                <Text style={styles.modalDeleteButtonText}>Delete</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

type LocationOptionCardProps = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  meta: string;
  isActive: boolean;
  onPress: () => void;
  onPressEdit?: () => void;
  onPressDelete?: () => void;
};

function LocationOptionCard({
  icon,
  title,
  subtitle,
  meta,
  isActive,
  onPress,
  onPressEdit,
  onPressDelete,
}: LocationOptionCardProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.optionCard,
        isActive ? styles.optionCardActive : null,
        pressed ? styles.optionCardPressed : null,
      ]}
    >
      <View style={[styles.optionIcon, isActive ? styles.optionIconActive : null]}>
        <Ionicons name={icon} size={18} color={isActive ? colors.surface : colors.ink} />
      </View>

      <View style={styles.optionCopy}>
        <View style={styles.optionTitleRow}>
          <Text style={styles.optionTitle}>{title}</Text>
          {isActive ? (
            <View style={styles.optionActiveBadge}>
              <Text style={styles.optionActiveBadgeText}>Selected</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.optionSubtitle}>{subtitle}</Text>
        <Text style={styles.optionMeta}>{meta}</Text>
      </View>

      <View style={styles.optionActions}>
        {onPressEdit ? (
          <Pressable
            onPress={(event) => {
              event.stopPropagation();
              onPressEdit();
            }}
            style={styles.optionEditButton}
          >
            <Ionicons name="create-outline" size={16} color={colors.ink} />
          </Pressable>
        ) : null}
        {onPressDelete ? (
          <Pressable
            onPress={(event) => {
              event.stopPropagation();
              onPressDelete();
            }}
            style={styles.optionDeleteButton}
          >
            <Ionicons name="trash-outline" size={16} color={colors.coral} />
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
  safeArea: {
    flex: 1,
    backgroundColor: colors.shell,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  backButton: {
    width: 46,
    height: 46,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  headerCopy: {
    flex: 1,
    gap: 4,
    paddingTop: 2,
  },
  headerTitle: {
    ...typography.title,
    color: colors.ink,
  },
  headerSubtitle: {
    ...typography.body,
    color: colors.muted,
  },
  content: {
    paddingHorizontal: spacing.lg,
    gap: spacing.xl,
  },
  section: {
    gap: spacing.md,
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
    backgroundColor: colors.surface,
  },
  sectionActionText: {
    ...typography.caption,
    color: colors.coral,
  },
  optionList: {
    gap: spacing.md,
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.soft,
  },
  optionCardActive: {
    borderColor: colors.rose,
    backgroundColor: "#FFF1F5",
    ...shadows.card,
  },
  optionCardPressed: {
    opacity: 0.84,
  },
  optionIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF0E8",
  },
  optionIconActive: {
    backgroundColor: colors.rose,
  },
  optionCopy: {
    flex: 1,
    gap: 4,
  },
  optionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  optionTitle: {
    ...typography.label,
    color: colors.ink,
    flex: 1,
  },
  optionSubtitle: {
    ...typography.body,
    color: colors.ink,
  },
  optionMeta: {
    ...typography.small,
    color: colors.muted,
  },
  optionActions: {
    alignItems: "center",
    gap: spacing.sm,
  },
  optionEditButton: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  optionDeleteButton: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF1E8",
  },
  optionActiveBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
  },
  optionActiveBadgeText: {
    ...typography.caption,
    color: colors.rose,
  },
  emptyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  emptyIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF0E8",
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
  },
  mapButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: "#EAF0FF",
    ...shadows.soft,
  },
  mapButtonIcon: {
    width: 46,
    height: 46,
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
  },
  mapButtonSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  limitCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  limitIconWrap: {
    width: 42,
    height: 42,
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
  },
  limitSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    paddingHorizontal: spacing.lg,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(30, 34, 43, 0.28)",
  },
  modalCard: {
    padding: spacing.lg,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    gap: spacing.md,
    ...shadows.card,
  },
  modalIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF1E8",
  },
  modalTitle: {
    ...typography.title,
    color: colors.ink,
  },
  modalSubtitle: {
    ...typography.body,
    color: colors.muted,
  },
  modalActions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  modalGhostButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  modalGhostButtonText: {
    ...typography.label,
    color: colors.ink,
  },
  modalDeleteButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.rose,
  },
  modalDeleteButtonText: {
    ...typography.label,
    color: colors.surface,
  },
});
