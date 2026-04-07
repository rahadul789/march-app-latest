import { useEffect, useMemo, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Network from "expo-network";

import { useNetworkStore } from "@/src/store/network-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";

function mapNetworkStatus(
  state: Network.NetworkState,
): "online" | "unstable" | "offline" {
  if (
    state.type === Network.NetworkStateType.NONE ||
    state.isConnected === false ||
    state.isInternetReachable === false
  ) {
    return "offline";
  }

  if (
    state.type === Network.NetworkStateType.UNKNOWN ||
    state.isInternetReachable == null
  ) {
    return "unstable";
  }

  return "online";
}

export function NetworkStatusBridge() {
  const insets = useSafeAreaInsets();
  const status = useNetworkStore((state) => state.status);
  const setStatus = useNetworkStore((state) => state.setStatus);
  const setInitialized = useNetworkStore((state) => state.setInitialized);
  const slide = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let mounted = true;

    async function syncInitialState() {
      const state = await Network.getNetworkStateAsync();

      if (!mounted) {
        return;
      }

      setStatus(mapNetworkStatus(state));
      setInitialized(true);
    }

    void syncInitialState();

    const subscription = Network.addNetworkStateListener((state) => {
      setStatus(mapNetworkStatus(state));
      setInitialized(true);
    });

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, [setInitialized, setStatus]);

  useEffect(() => {
    Animated.spring(slide, {
      toValue: status === "online" ? 0 : 1,
      useNativeDriver: true,
      damping: 18,
      stiffness: 180,
      mass: 0.7,
    }).start();
  }, [slide, status]);

  const banner = useMemo(() => {
    if (status === "offline") {
      return {
        icon: "cloud-offline-outline" as const,
        text: "You're offline. Checkout and live updates will resume when you reconnect.",
        backgroundColor: "#FFF2ED",
        borderColor: "#FFD7C7",
        iconColor: colors.coral,
      };
    }

    if (status === "unstable") {
      return {
        icon: "cellular-outline" as const,
        text: "Network looks weak. Some screens may load slowly for a moment.",
        backgroundColor: "#FFF6E3",
        borderColor: "#F6DFC0",
        iconColor: colors.warning,
      };
    }

    return null;
  }, [status]);

  if (!banner) {
    return null;
  }

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wrap,
        {
          top: insets.top + spacing.xs,
          transform: [
            {
              translateY: slide.interpolate({
                inputRange: [0, 1],
                outputRange: [-26, 0],
              }),
            },
          ],
          opacity: slide,
        },
      ]}
    >
      <View
        style={[
          styles.banner,
          {
            backgroundColor: banner.backgroundColor,
            borderColor: banner.borderColor,
          },
        ]}
      >
        <Ionicons name={banner.icon} size={16} color={banner.iconColor} />
        <Text style={styles.bannerText}>{banner.text}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 200,
  },
  banner: {
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    ...shadows.soft,
  },
  bannerText: {
    ...typography.small,
    color: colors.ink,
    flex: 1,
  },
});
