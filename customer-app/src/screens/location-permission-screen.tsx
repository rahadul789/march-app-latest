import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Linking, StyleSheet, View } from "react-native";

import { LocationAccessGate } from "@/src/components/location/location-access-gate";
import {
  getDeviceLocationAddress,
  getForegroundLocationPermission,
  getLocationServicesEnabled,
  requestForegroundLocationPermission,
} from "@/src/lib/location-service";
import { useLocationStore } from "@/src/store/location-store";
import { colors } from "@/src/theme";

type GateMode = "intro" | "denied";

export function LocationPermissionScreen() {
  const [mode, setMode] = useState<GateMode>("intro");
  const [isLoading, setIsLoading] = useState(true);
  const hasAutoPromptedRef = useRef(false);
  const setCurrentLocationAddress = useLocationStore(
    (state) => state.setCurrentLocationAddress,
  );
  const activateCurrentLocation = useLocationStore(
    (state) => state.activateCurrentLocation,
  );

  const resolveLocationAccess = useCallback(
    async ({ shouldPrompt }: { shouldPrompt: boolean }) => {
      setIsLoading(true);

      try {
        let permission = await getForegroundLocationPermission();

        if (
          shouldPrompt &&
          !permission.granted &&
          permission.canAskAgain &&
          !hasAutoPromptedRef.current
        ) {
          hasAutoPromptedRef.current = true;
          permission = await requestForegroundLocationPermission();
        }

        if (!permission.granted) {
          setMode(
            permission.status === "denied" && permission.canAskAgain === false
              ? "denied"
              : "intro",
          );
          return;
        }

        const servicesEnabled = await getLocationServicesEnabled();

        if (!servicesEnabled) {
          setMode("intro");
          return;
        }

        const nextCurrentAddress = await getDeviceLocationAddress({
          preferFresh: true,
        });

        if (!nextCurrentAddress) {
          setMode("intro");
          return;
        }

        setCurrentLocationAddress(nextCurrentAddress);
        activateCurrentLocation();
        router.replace("/(tabs)");
      } finally {
        setIsLoading(false);
      }
    },
    [activateCurrentLocation, setCurrentLocationAddress],
  );

  useEffect(() => {
    void resolveLocationAccess({
      shouldPrompt: true,
    });

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void resolveLocationAccess({
          shouldPrompt: false,
        });
      }
    });

    return () => {
      subscription.remove();
    };
  }, [resolveLocationAccess]);

  return (
    <View style={styles.screen}>
      <LocationAccessGate
        mode={mode}
        isLoading={isLoading}
        onRequestLocation={() => {
          void resolveLocationAccess({ shouldPrompt: true });
        }}
        onOpenSettings={() => {
          void Linking.openSettings();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.shell,
  },
});
