import { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";

import { colors, radius, spacing } from "@/src/theme";

export function InlineLoader({
  tint = colors.surface,
  dotSize = 6,
}: {
  tint?: string;
  dotSize?: number;
}) {
  const pulseValues = useRef(
    [0, 1, 2].map(() => new Animated.Value(0.45)),
  ).current;

  useEffect(() => {
    const loops = pulseValues.map((value, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(index * 120),
          Animated.timing(value, {
            toValue: 1,
            duration: 380,
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0.45,
            duration: 380,
            useNativeDriver: true,
          }),
        ]),
      ),
    );

    loops.forEach((loop) => loop.start());

    return () => {
      loops.forEach((loop) => loop.stop());
    };
  }, [pulseValues]);

  return (
    <View style={styles.row}>
      {pulseValues.map((value, index) => (
        <Animated.View
          key={index}
          style={[
            styles.dot,
            {
              width: dotSize,
              height: dotSize,
              borderRadius: radius.full,
              backgroundColor: tint,
              opacity: value,
              transform: [
                {
                  scale: value.interpolate({
                    inputRange: [0.45, 1],
                    outputRange: [0.82, 1.08],
                  }),
                },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
  },
  dot: {},
});
