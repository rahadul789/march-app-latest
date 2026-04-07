import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { useCartStore } from "@/src/store/cart-store";
import { colors, radius, shadows, typography } from "@/src/theme";

export default function TabsLayout() {
  const cartItemCount = useCartStore((state) =>
    state.items.reduce((total, item) => total + item.quantity, 0),
  );

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: "fade",
        sceneStyle: {
          backgroundColor: colors.shell,
        },
        tabBarActiveTintColor: colors.rose,
        tabBarInactiveTintColor: colors.muted,
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          ...typography.caption,
          marginTop: 3,
          marginBottom: 2,
        },
        tabBarStyle: {
          height: 86,
          paddingTop: 10,
          paddingBottom: 12,
          paddingHorizontal: 10,
          borderTopWidth: 1,
          borderColor: "rgba(255,122,89,0.08)",
          backgroundColor: "rgba(255,248,243,0.98)",
          borderTopLeftRadius: 30,
          borderTopRightRadius: 30,
          ...shadows.card,
        },
        tabBarItemStyle: {
          borderRadius: radius.lg,
          marginHorizontal: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon
              color={color}
              focused={focused}
              name={focused ? "home" : "home-outline"}
              accentColor="#FFE3D5"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="browse"
        options={{
          title: "Browse",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon
              color={color}
              focused={focused}
              name={focused ? "compass" : "compass-outline"}
              accentColor="#DDE8FF"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: "Cart",
          tabBarBadge: cartItemCount > 0 ? cartItemCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.rose,
            color: colors.surface,
            ...typography.caption,
          },
          tabBarIcon: ({ color, focused }) => (
            <TabIcon
              color={color}
              focused={focused}
              name={focused ? "bag" : "bag-outline"}
              accentColor="#FFD7E8"
              emphasized
            />
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: "Orders",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon
              color={color}
              focused={focused}
              name={focused ? "receipt" : "receipt-outline"}
              accentColor="#E2FFF0"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon
              color={color}
              focused={focused}
              name={focused ? "person" : "person-outline"}
              accentColor="#FFF1C8"
            />
          ),
        }}
      />
    </Tabs>
  );
}

type TabIconProps = {
  color: string;
  focused: boolean;
  name: keyof typeof Ionicons.glyphMap;
  accentColor: string;
  emphasized?: boolean;
};

function TabIcon({
  color,
  focused,
  name,
  accentColor,
  emphasized = false,
}: TabIconProps) {
  return (
    <View
      style={[
        styles.iconWrap,
        focused ? { backgroundColor: accentColor } : styles.iconWrapIdle,
        emphasized && focused ? styles.iconWrapEmphasized : null,
      ]}
    >
      <Ionicons name={name} size={22} color={color} />
      {emphasized ? (
        <View
          style={[
            styles.cartSpark,
            focused ? styles.cartSparkActive : null,
          ]}
        >
          <Text style={styles.cartSparkText}>+</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    width: 44,
    height: 36,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  iconWrapIdle: {
    backgroundColor: "transparent",
  },
  iconWrapEmphasized: {
    shadowColor: "rgba(255, 99, 146, 0.28)",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 14,
    elevation: 4,
  },
  cartSpark: {
    position: "absolute",
    top: -3,
    right: -2,
    width: 14,
    height: 14,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  cartSparkActive: {
    backgroundColor: colors.surface,
  },
  cartSparkText: {
    ...typography.caption,
    color: colors.ink,
    lineHeight: 14,
  },
});
