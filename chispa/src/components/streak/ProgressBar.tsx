import { useEffect } from "react";
import { View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { useColors } from "@/theme";

// Barra que se llena con animación al mostrarse
export default function ProgressBar({ value, color }: { value: number; color?: string }) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);
  const target = Math.max(0, Math.min(1, value));

  useEffect(() => {
    progress.set(reduceMotion ? target : withDelay(250, withTiming(target, { duration: 900, easing: Easing.out(Easing.cubic) })));
  }, [target, reduceMotion, progress]);

  const fill = useAnimatedStyle(() => ({ width: `${progress.get() * 100}%` }));

  return (
    <View style={{ height: 12, borderRadius: 6, backgroundColor: colors.divider, overflow: "hidden" }}>
      <Animated.View style={[{ height: "100%", borderRadius: 6, backgroundColor: color ?? colors.accent }, fill]} />
    </View>
  );
}
