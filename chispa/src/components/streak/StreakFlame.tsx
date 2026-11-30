import { useEffect } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  Easing,
  ZoomIn,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { levelFor } from "@/lib/streak";

// Flama que "respira" y crece con la racha. Respeta la opción de reducir movimiento del sistema.
export default function StreakFlame({ streak }: { streak: number }) {
  const { level } = levelFor(streak);
  const reduceMotion = useReducedMotion();
  const t = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    t.set(withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(t);
  }, [reduceMotion, t]);

  const flame = useAnimatedStyle(() => ({
    transform: [
      { scaleY: 1 + t.get() * 0.07 },
      { scaleX: 1 - t.get() * 0.03 },
      { rotate: `${(t.get() - 0.5) * 5}deg` },
    ],
  }));
  const glow = useAnimatedStyle(() => ({
    opacity: 0.55 + t.get() * 0.45,
    transform: [{ scale: 1 + t.get() * 0.08 }],
  }));

  const box = Math.round(level.size * 1.6);
  const ring = (k: number) => ({
    position: "absolute" as const,
    width: box * k,
    height: box * k,
    borderRadius: (box * k) / 2,
    backgroundColor: level.glow,
  });

  return (
    <View style={{ width: box, height: box, alignItems: "center", justifyContent: "center" }} importantForAccessibility="no-hide-descendants">
      <Animated.View style={[ring(1), glow]} />
      <Animated.View style={[ring(0.68), glow]} />
      {/* key: al subir de nivel la flama vuelve a "aparecer" con un salto */}
      <Animated.View key={level.name} entering={ZoomIn.springify().damping(10)}>
        <Animated.View style={[{ alignItems: "center", justifyContent: "flex-end" }, flame]}>
          <Ionicons name="flame" size={level.size} color={level.color} />
          <Ionicons
            name="flame"
            size={level.size * 0.42}
            color="#FFE7A3"
            style={{ position: "absolute", bottom: level.size * 0.1 }}
          />
        </Animated.View>
      </Animated.View>
    </View>
  );
}
