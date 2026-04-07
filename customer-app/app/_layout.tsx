import { useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { View } from "react-native";

import { NetworkStatusBridge } from "@/src/components/app/network-status-bridge";
import { PushNotificationsBridge } from "@/src/components/app/push-notifications-bridge";
import { colors } from "@/src/theme";

export default function RootLayout() {
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.shell);
  }, []);

  return (
    <View style={{ flex: 1 }}>
      <StatusBar style="dark" />
      <NetworkStatusBridge />
      <PushNotificationsBridge />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: colors.shell,
          },
          animation: "fade",
        }}
      />
    </View>
  );
}
