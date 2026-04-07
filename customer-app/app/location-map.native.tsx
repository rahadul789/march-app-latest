import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Easing,
  Keyboard,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import MapView, { type Region } from "react-native-maps";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { InlineLoader } from "@/src/components/ui/inline-loader";
import {
  CURRENT_LOCATION_ID,
  CURRENT_LOCATION_LABEL,
  DEFAULT_MAP_ZOOM_LEVEL,
  MAX_MAP_ZOOM_LEVEL,
  MIN_MAP_ZOOM_LEVEL,
  hasMeaningfulLocationAddress,
  isLocationPlaceholderAddress,
  type MapRegion,
  toMapRegion,
} from "@/src/lib/location";
import {
  getDeviceCoordinates,
  getForegroundLocationPermission,
  reverseGeocodeToAddress,
} from "@/src/lib/location-service";
import { useLocationStore } from "@/src/store/location-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";

export default function LocationMapScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    addressId?: string;
    label?: string;
    addressLine?: string;
    area?: string;
    landmark?: string;
    latitude?: string;
    longitude?: string;
    source?: "current" | "saved";
  }>();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView | null>(null);
  const mapReadyRef = useRef(false);
  const reverseGeocodeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasInitialCameraRef = useRef(false);
  const isDraggingRef = useRef(false);
  const pinPulseLoopRef = useRef<Animated.CompositeAnimation | null>(null);

  const activeAddress = useLocationStore((state) => state.activeAddress);
  const setCurrentLocationAddress = useLocationStore(
    (state) => state.setCurrentLocationAddress,
  );
  const activateCurrentLocation = useLocationStore(
    (state) => state.activateCurrentLocation,
  );
  const saveAddress = useLocationStore((state) => state.saveAddress);

  const [initialContext] = useState(() => {
    const hasRouteCoordinates =
      params.latitude !== undefined &&
      params.longitude !== undefined &&
      Number.isFinite(Number(params.latitude)) &&
      Number.isFinite(Number(params.longitude));

    const address = hasRouteCoordinates
      ? {
          id: params.addressId ?? activeAddress.id,
          label: params.label ?? activeAddress.label,
          addressLine: params.addressLine ?? activeAddress.addressLine,
          area: params.area ?? activeAddress.area,
          landmark: params.landmark || activeAddress.landmark,
          location: {
            latitude: Number(params.latitude),
            longitude: Number(params.longitude),
          },
        }
      : activeAddress;

    const source =
      params.source === "saved" || params.source === "current"
        ? params.source
        : address.id === CURRENT_LOCATION_ID
          ? "current"
          : "saved";

    return {
      address,
      source,
    };
  });

  const initialAddress = initialContext.address;
  const initialSource = initialContext.source;

  const [region, setRegion] = useState<MapRegion>(() =>
    toMapRegion(initialAddress.location),
  );
  const [addressLine, setAddressLine] = useState(initialAddress.addressLine);
  const [area, setArea] = useState(initialAddress.area);
  const [manualAddress, setManualAddress] = useState(initialAddress.landmark ?? "");
  const [isResolvingAddress, setResolvingAddress] = useState(false);
  const [isLocating, setLocating] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const pinLift = useRef(new Animated.Value(0)).current;
  const pinPulse = useRef(new Animated.Value(1)).current;
  const pinBob = useRef(new Animated.Value(0)).current;
  const pinHalo = useRef(new Animated.Value(0)).current;
  const currentPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const bobAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pinBob, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pinBob, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );

    const haloAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pinHalo, {
          toValue: 1,
          duration: 1500,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pinHalo, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );

    bobAnimation.start();
    haloAnimation.start();

    return () => {
      bobAnimation.stop();
      haloAnimation.stop();

      if (reverseGeocodeTimerRef.current) {
        clearTimeout(reverseGeocodeTimerRef.current);
      }

      pinPulseLoopRef.current?.stop();
    };
  }, [pinBob, pinHalo]);

  useEffect(() => {
    let isMounted = true;

    async function bootstrapMap() {
      const syncInitialRegion = (location: {
        latitude: number;
        longitude: number;
      }) => {
        const nextRegion = toMapRegion(location);
        setRegion(nextRegion);

        if (mapReadyRef.current) {
          focusCamera(location.latitude, location.longitude, {
            animated: false,
            zoom: DEFAULT_MAP_ZOOM_LEVEL,
          });
        }
      };

      const resolveInitialAddress = async (location: {
        latitude: number;
        longitude: number;
      }) => {
        setResolvingAddress(true);

        const resolved = await reverseGeocodeToAddress(location, {
          id: initialAddress.id,
          label: initialAddress.label,
        });

        if (!isMounted) {
          return;
        }

        setAddressLine(resolved.addressLine);
        setArea(resolved.area);
        setResolvingAddress(false);
      };

      const permission = await getForegroundLocationPermission();

      if (!isMounted) {
        return;
      }

      syncInitialRegion(initialAddress.location);

      const shouldRefreshCurrentSpot =
        initialAddress.id === CURRENT_LOCATION_ID &&
        initialAddress.label === CURRENT_LOCATION_LABEL &&
        isLocationPlaceholderAddress(initialAddress);

      if (!shouldRefreshCurrentSpot) {
        if (!hasMeaningfulLocationAddress(initialAddress)) {
          await resolveInitialAddress(initialAddress.location);
        }
        return;
      }

      if (!permission.granted) {
        await resolveInitialAddress(initialAddress.location);
        return;
      }

      setLocating(true);
      const coordinates = await getDeviceCoordinates();

      if (!isMounted) {
        return;
      }

      if (coordinates) {
        syncInitialRegion(coordinates);
        await resolveInitialAddress(coordinates);
      } else {
        await resolveInitialAddress(initialAddress.location);
      }

      if (isMounted) {
        setLocating(false);
      }
    }

    void bootstrapMap();

    return () => {
      isMounted = false;
    };
  }, [initialAddress]);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSubscription = Keyboard.addListener(showEvent, (event) => {
      setKeyboardHeight(event.endCoordinates.height);
    });

    const hideSubscription = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  async function resolveAddress(location: { latitude: number; longitude: number }) {
    setResolvingAddress(true);

    const resolved = await reverseGeocodeToAddress(location, {
      id: initialAddress.id,
      label: initialAddress.label,
    });

    setAddressLine(resolved.addressLine);
    setArea(resolved.area);
    setResolvingAddress(false);
  }

  function focusCamera(
    latitude: number,
    longitude: number,
    options?: {
      animated?: boolean;
      zoom?: number;
    },
  ) {
    const nextCamera = {
      center: { latitude, longitude },
      zoom: options?.zoom ?? DEFAULT_MAP_ZOOM_LEVEL,
      heading: 0,
      pitch: 0,
    };

    if (options?.animated === false) {
      mapRef.current?.setCamera(nextCamera);
      return;
    }

    mapRef.current?.animateCamera(nextCamera, { duration: 320 });
  }

  function applyRegion(
    location: { latitude: number; longitude: number },
    options?: {
      animated?: boolean;
      zoom?: number;
    },
  ) {
    const nextRegion = toMapRegion(location);
    setRegion(nextRegion);

    if (mapReadyRef.current) {
      focusCamera(location.latitude, location.longitude, options);
    }

    void resolveAddress(location);
  }

  function startDraggingPin() {
    if (isDraggingRef.current) {
      return;
    }

    isDraggingRef.current = true;

    Animated.timing(pinLift, {
      toValue: 1,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    pinPulseLoopRef.current = Animated.loop(
      Animated.sequence([
        Animated.timing(pinPulse, {
          toValue: 1.08,
          duration: 320,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pinPulse, {
          toValue: 1,
          duration: 320,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );

    pinPulseLoopRef.current.start();
  }

  function stopDraggingPin() {
    isDraggingRef.current = false;
    pinPulseLoopRef.current?.stop();
    pinPulse.setValue(1);

    Animated.timing(pinLift, {
      toValue: 0,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }

  function handleRegionChange() {
    startDraggingPin();
  }

  function handleRegionChangeComplete(nextRegion: Region) {
    stopDraggingPin();
    setRegion(nextRegion);

    if (reverseGeocodeTimerRef.current) {
      clearTimeout(reverseGeocodeTimerRef.current);
    }

    reverseGeocodeTimerRef.current = setTimeout(() => {
      void resolveAddress({
        latitude: nextRegion.latitude,
        longitude: nextRegion.longitude,
      });
    }, 260);
  }

  async function handleGoToCurrentLocation() {
    setLocating(true);
    void Haptics.selectionAsync().catch(() => undefined);

    Animated.sequence([
      Animated.timing(currentPulse, {
        toValue: 1.08,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(currentPulse, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();

    try {
      const permission = await getForegroundLocationPermission();

      if (!permission.granted) {
        Alert.alert(
          "Location access needed",
          "Turn on location so we can center the map on your current spot.",
          [
            { text: "Not now", style: "cancel" },
            {
              text: "Open settings",
              onPress: () => {
                void Linking.openSettings();
              },
            },
          ],
        );
        return;
      }

      const coordinates = await getDeviceCoordinates({ preferFresh: true });

      if (!coordinates) {
        Alert.alert(
          "Location unavailable",
          "We couldn't read your current location right now. Try again in a moment.",
        );
        return;
      }

      applyRegion(coordinates, {
        animated: true,
        zoom: DEFAULT_MAP_ZOOM_LEVEL,
      });
    } finally {
      setLocating(false);
    }
  }

  function handleConfirmLocation() {
    const nextAddress = {
      ...initialAddress,
      addressLine,
      area,
      landmark: manualAddress.trim() || undefined,
      location: {
        latitude: region.latitude,
        longitude: region.longitude,
      },
    };

    if (initialSource === "current") {
      setCurrentLocationAddress(nextAddress);
      activateCurrentLocation();
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined,
      );
      router.back();
      return;
    }

    const result = saveAddress(nextAddress, { activate: true });

    if (!result.ok) {
      Alert.alert(
        "Saved place limit reached",
        "You can keep up to 3 saved places for now. Edit an existing one instead.",
      );
      return;
    }

    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => undefined,
    );
    router.back();
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar style="dark" backgroundColor={colors.shell} />

      <View style={styles.header}>
        <Pressable style={styles.headerButton} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color={colors.ink} />
        </Pressable>

        <View style={styles.headerCopy}>
          <Text style={styles.headerTitle}>Choose from map</Text>
          <Text style={styles.headerSubtitle}>
            Drag the map to fine-tune the exact delivery spot.
          </Text>
        </View>

        <Pressable style={styles.headerLocateButton} onPress={handleGoToCurrentLocation}>
          {isLocating ? (
            <InlineLoader tint={colors.surface} />
          ) : (
            <Ionicons name="locate" size={18} color={colors.surface} />
          )}
        </Pressable>
      </View>

      <View style={styles.mapWrap}>
        <MapView
          ref={mapRef}
          style={styles.map}
          initialCamera={{
            center: initialAddress.location,
            zoom: DEFAULT_MAP_ZOOM_LEVEL,
            heading: 0,
            pitch: 0,
          }}
          minZoomLevel={MIN_MAP_ZOOM_LEVEL}
          maxZoomLevel={MAX_MAP_ZOOM_LEVEL}
          rotateEnabled={false}
          pitchEnabled={false}
          showsCompass={false}
          showsBuildings
          toolbarEnabled={false}
          showsUserLocation
          showsMyLocationButton={false}
          onRegionChange={handleRegionChange}
          onRegionChangeComplete={handleRegionChangeComplete}
          onMapReady={() => {
            mapReadyRef.current = true;

            if (hasInitialCameraRef.current) {
              return;
            }

            hasInitialCameraRef.current = true;
            focusCamera(region.latitude, region.longitude, {
              animated: false,
              zoom: DEFAULT_MAP_ZOOM_LEVEL,
            });
          }}
        />

        <View pointerEvents="none" style={styles.centerPinWrap}>
          <Animated.View
            style={[
              styles.pinShadow,
              {
                transform: [
                  {
                    scale: pinLift.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 0.72],
                    }),
                  },
                ],
                opacity: pinLift.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.22, 0.08],
                }),
              },
            ]}
          />

          <Animated.View
            style={[
              styles.pinHalo,
              {
                transform: [
                  {
                    scale: pinHalo.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.7, 1.45],
                    }),
                  },
                ],
                opacity: pinHalo.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.24, 0],
                }),
              },
            ]}
          />

          <Animated.View
            style={[
              styles.pinWrap,
              {
                transform: [
                  {
                    translateY: pinLift.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, -18],
                    }),
                  },
                  {
                    translateY: pinBob.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, -4],
                    }),
                  },
                  { scale: pinPulse },
                ],
              },
            ]}
          >
            <Ionicons name="location" size={40} color={colors.rose} />
          </Animated.View>
        </View>

        <Animated.View
          style={[
            styles.currentLocationFab,
            {
              transform: [{ scale: currentPulse }],
              bottom: Math.max(insets.bottom, spacing.md) + spacing.sm,
            },
          ]}
        >
          <Pressable
            style={styles.currentLocationFabInner}
            onPress={handleGoToCurrentLocation}
          >
            {isLocating ? (
              <InlineLoader tint={colors.ink} />
            ) : (
              <Ionicons name="navigate" size={20} color={colors.ink} />
            )}
          </Pressable>
        </Animated.View>
      </View>

      <View
        style={[
          styles.bottomCard,
          {
            marginBottom: keyboardHeight
              ? Math.max(keyboardHeight - insets.bottom - spacing.sm, spacing.md)
              : 0,
            paddingBottom: Math.max(insets.bottom, 8),
          },
        ]}
      >
        <View style={styles.cardGlowWarm} />
        <View style={styles.cardGlowCool} />

        <View style={styles.bottomTopRow}>
          <View style={styles.bottomIcon}>
            <Ionicons name="pin" size={16} color={colors.ink} />
          </View>

            <View style={styles.bottomCopy}>
            <Text style={styles.bottomLabel}>
              {initialSource === "current" ? "Current location" : "Saved place"}
            </Text>
            <Text style={styles.bottomTitle} numberOfLines={3}>
              {addressLine}
            </Text>
            <Text style={styles.bottomSubtitle} numberOfLines={3}>
              {area}
            </Text>
          </View>

          {isResolvingAddress ? (
            <View style={styles.statusPill}>
              <InlineLoader tint={colors.ink} dotSize={5} />
            </View>
          ) : null}
        </View>

        <View style={styles.manualFieldWrap}>
          <Text style={styles.manualFieldLabel}>Address details (optional)</Text>
          <TextInput
            value={manualAddress}
            onChangeText={setManualAddress}
            placeholder="Flat, floor, landmark, or short delivery note"
            placeholderTextColor={colors.muted}
            style={styles.manualFieldInput}
            multiline
            numberOfLines={2}
            textAlignVertical="top"
          />
        </View>

        <Pressable style={styles.confirmButton} onPress={handleConfirmLocation}>
          <Text style={styles.confirmButtonText}>
            {initialSource === "current"
              ? "Save current location"
              : initialAddress.id.startsWith("draft-")
                ? "Save place"
                : "Update place"}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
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
  headerCopy: {
    flex: 1,
    gap: 2,
    paddingTop: 2,
  },
  headerButton: {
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
  },
  headerSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  headerLocateButton: {
    width: 46,
    height: 46,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.sky,
    ...shadows.soft,
  },
  mapWrap: {
    flex: 1,
    marginHorizontal: spacing.md,
    borderRadius: radius.xxl,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#F6EDE6",
  },
  map: {
    flex: 1,
  },
  centerPinWrap: {
    position: "absolute",
    top: "50%",
    left: 0,
    right: 0,
    alignItems: "center",
    marginTop: -34,
  },
  pinHalo: {
    position: "absolute",
    width: 46,
    height: 46,
    borderRadius: radius.full,
    backgroundColor: "rgba(255, 99, 146, 0.26)",
  },
  pinShadow: {
    position: "absolute",
    bottom: -8,
    width: 26,
    height: 10,
    borderRadius: radius.full,
    backgroundColor: "#000000",
  },
  pinWrap: {
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.rose,
    shadowOpacity: 0.24,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
  },
  currentLocationFab: {
    position: "absolute",
    right: spacing.md,
  },
  currentLocationFabInner: {
    width: 54,
    height: 54,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  bottomCard: {
    overflow: "hidden",
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    marginBottom: 0,
    minHeight: 248,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    gap: spacing.sm,
    ...shadows.card,
  },
  cardGlowWarm: {
    position: "absolute",
    top: -26,
    right: -18,
    width: 120,
    height: 120,
    borderRadius: radius.full,
    backgroundColor: "#FFD6A8",
    opacity: 0.55,
  },
  cardGlowCool: {
    position: "absolute",
    bottom: -42,
    left: -24,
    width: 110,
    height: 110,
    borderRadius: radius.full,
    backgroundColor: "#C9D8FF",
    opacity: 0.45,
  },
  bottomTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    minHeight: 112,
  },
  bottomIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EBF1FF",
  },
  bottomCopy: {
    flex: 1,
    gap: 4,
    minHeight: 112,
  },
  bottomLabel: {
    ...typography.caption,
    color: colors.muted,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  bottomTitle: {
    color: colors.ink,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "800",
  },
  bottomSubtitle: {
    ...typography.small,
    color: colors.muted,
    lineHeight: 18,
  },
  statusPill: {
    width: 30,
    height: 30,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF2C8",
  },
  manualFieldWrap: {
    gap: 6,
  },
  manualFieldLabel: {
    ...typography.caption,
    color: colors.muted,
    textTransform: "uppercase",
    letterSpacing: 0.7,
  },
  manualFieldInput: {
    minHeight: 64,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.shell,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.ink,
    ...typography.body,
  },
  confirmButton: {
    minHeight: 54,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.rose,
  },
  confirmButtonText: {
    ...typography.label,
    color: colors.surface,
  },
});
