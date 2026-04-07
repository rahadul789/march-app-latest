import { useCallback, useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { InlineLoader } from "@/src/components/ui/inline-loader";
import {
  getDeviceLocationAddress,
  getForegroundLocationPermission,
  getLocationServicesEnabled,
} from "@/src/lib/location-service";
import { useLocationStore } from "@/src/store/location-store";
import { colors, radius, spacing, typography } from "@/src/theme";

const SPLASH_DURATION_MS = 1550;

export function SplashEntryScreen() {
  const cardTranslate = useRef(new Animated.Value(18)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const badgeScale = useRef(new Animated.Value(0.9)).current;
  const setCurrentLocationAddress = useLocationStore(
    (state) => state.setCurrentLocationAddress,
  );
  const activateCurrentLocation = useLocationStore(
    (state) => state.activateCurrentLocation,
  );

  const resolveInitialRoute = useCallback(async () => {
    const permission = await getForegroundLocationPermission();
    const servicesEnabled = await getLocationServicesEnabled();

    if (!permission.granted || !servicesEnabled) {
      router.replace("/location-permission" as never);
      return;
    }

    const nextCurrentAddress = await getDeviceLocationAddress();

    if (nextCurrentAddress) {
      setCurrentLocationAddress(nextCurrentAddress);
      activateCurrentLocation();
    }

    router.replace("/(tabs)" as never);
  }, [activateCurrentLocation, setCurrentLocationAddress]);

  useEffect(() => {
    const entrance = Animated.parallel([
      Animated.timing(cardTranslate, {
        toValue: 0,
        duration: 620,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: 520,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(badgeScale, {
        toValue: 1,
        damping: 14,
        stiffness: 170,
        mass: 0.72,
        useNativeDriver: true,
      }),
    ]);

    entrance.start();

    const timer = setTimeout(() => {
      void resolveInitialRoute();
    }, SPLASH_DURATION_MS);

    return () => {
      entrance.stop();
      clearTimeout(timer);
    };
  }, [badgeScale, cardOpacity, cardTranslate, resolveInitialRoute]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.shell}>
        <View style={styles.orbWarm} />
        <View style={styles.orbCool} />

        <Animated.View
          style={[
            styles.centerWrap,
            {
              opacity: cardOpacity,
              transform: [{ translateY: cardTranslate }],
            },
          ]}
        >
          <Animated.View
            style={[
              styles.badge,
              {
                transform: [{ scale: badgeScale }],
              },
            ]}
          >
            <Text style={styles.badgeText}>OMT</Text>
          </Animated.View>

          <Text style={styles.title}>Food that feels quick, clear, and local.</Text>
          <Text style={styles.subtitle}>
            Opening your nearby restaurants, offers, and delivery flow in one smooth step.
          </Text>

          <View style={styles.loaderRow}>
            <InlineLoader tint={colors.ink} dotSize={7} />
            <Text style={styles.loaderText}>Getting things ready</Text>
          </View>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFF7EF",
  },
  shell: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
    overflow: "hidden",
  },
  orbWarm: {
    position: "absolute",
    top: -80,
    right: -30,
    width: 240,
    height: 240,
    borderRadius: radius.full,
    backgroundColor: "#FFD978",
    opacity: 0.72,
  },
  orbCool: {
    position: "absolute",
    bottom: -70,
    left: -40,
    width: 220,
    height: 220,
    borderRadius: radius.full,
    backgroundColor: "#FFB0C8",
    opacity: 0.48,
  },
  centerWrap: {
    alignItems: "center",
    gap: spacing.md,
    maxWidth: 320,
  },
  badge: {
    width: 96,
    height: 96,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ink,
  },
  badgeText: {
    ...typography.display,
    color: colors.surface,
    letterSpacing: 1,
  },
  title: {
    ...typography.display,
    color: colors.ink,
    textAlign: "center",
    fontSize: 30,
    lineHeight: 36,
  },
  subtitle: {
    ...typography.body,
    color: colors.muted,
    textAlign: "center",
  },
  loaderRow: {
    marginTop: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,0.78)",
  },
  loaderText: {
    ...typography.small,
    color: colors.ink,
  },
});
