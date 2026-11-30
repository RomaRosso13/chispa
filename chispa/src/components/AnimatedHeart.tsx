import { useEffect, useRef } from "react";
import { Ionicons } from "@expo/vector-icons";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from "react-native-reanimated";
import { useColors } from "@/theme";

type Props = {
  id: string; // frase a la que pertenece: si cambia, no se anima
  saved: boolean;
  size: number;
  idleColor?: string;
};

// Corazón que "late" al marcar una frase como favorita
export default function AnimatedHeart({ id, saved, size, idleColor }: Props) {
  const colors = useColors();
  const scale = useSharedValue(1);
  const prev = useRef({ id, saved });

  useEffect(() => {
    if (prev.current.id === id && saved && !prev.current.saved) {
      scale.set(withSequence(withSpring(1.35, { damping: 6, stiffness: 400 }), withSpring(1, { damping: 10 })));
    }
    prev.current = { id, saved };
  }, [id, saved, scale]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Animated.View style={style}>
      <Ionicons name={saved ? "heart" : "heart-outline"} size={size} color={saved ? colors.accent : (idleColor ?? colors.muted)} />
    </Animated.View>
  );
}
