import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CURRENT_LOCATION_ID } from "@/src/lib/location";
import { useLocationStore } from "@/src/store/location-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";

export default function LocationPickerFallbackScreen() {
  const router = useRouter();
  const currentAddress = useLocationStore((state) => state.currentAddress);
  const savedAddresses = useLocationStore((state) => state.savedAddresses);
  const activeAddressId = useLocationStore((state) => state.activeAddressId);
  const setActiveAddress = useLocationStore((state) => state.setActiveAddress);
  const activateCurrentLocation = useLocationStore(
    (state) => state.activateCurrentLocation,
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar style="dark" backgroundColor={colors.shell} />

      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color={colors.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>Choose delivery location</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Option
          title={currentAddress.label}
          subtitle={currentAddress.addressLine}
          meta={currentAddress.area}
          icon="locate"
          isActive={activeAddressId === CURRENT_LOCATION_ID}
          onPress={() => {
            activateCurrentLocation();
            router.back();
          }}
        />

        {savedAddresses.map((address) => (
          <Option
            key={address.id}
            title={address.label}
            subtitle={address.addressLine}
            meta={address.area}
            icon="bookmark-outline"
            isActive={activeAddressId === address.id}
            onPress={() => {
              setActiveAddress(address.id);
              router.back();
            }}
          />
        ))}

        <Pressable style={styles.mapButton} onPress={() => router.push("/location-map")}>
          <Ionicons name="map-outline" size={20} color={colors.ink} />
          <Text style={styles.mapButtonText}>Choose from map</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

type OptionProps = {
  title: string;
  subtitle: string;
  meta: string;
  icon: keyof typeof Ionicons.glyphMap;
  isActive: boolean;
  onPress: () => void;
};

function Option({ title, subtitle, meta, icon, isActive, onPress }: OptionProps) {
  return (
    <Pressable style={[styles.option, isActive ? styles.optionActive : null]} onPress={onPress}>
      <Ionicons name={icon} size={18} color={colors.ink} />
      <View style={styles.optionCopy}>
        <Text style={styles.optionTitle}>{title}</Text>
        <Text style={styles.optionSubtitle}>{subtitle}</Text>
        <Text style={styles.optionMeta}>{meta}</Text>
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
    alignItems: "center",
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
  headerTitle: {
    ...typography.title,
    color: colors.ink,
    flex: 1,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  option: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  optionActive: {
    borderWidth: 1,
    borderColor: colors.rose,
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
    ...typography.body,
    color: colors.ink,
  },
  optionMeta: {
    ...typography.small,
    color: colors.muted,
  },
  mapButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    minHeight: 54,
    borderRadius: radius.xl,
    backgroundColor: "#EAF0FF",
  },
  mapButtonText: {
    ...typography.label,
    color: colors.ink,
  },
});
