import { useEffect, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  Easing,
  FadeInDown,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { REWARDS, daysLabel, rewardPerks, type Reward } from "@/lib/streak";
import { showToast } from "@/lib/toast";
import { makeStyles, useColors } from "@/theme";

const NODE = 64;
const SPACING = 128; // distancia vertical entre paradas
const TOP = 48; // espacio para el marcador "Estás aquí" sobre la primera parada
const DOT_GAP = 16;

type Stop = Pick<Reward, "day" | "title" | "icon" | "desc"> & { perks: string[] };
const STOPS: Stop[] = [
  { day: 1, title: "Inicio", icon: "footsteps", desc: "Aquí empieza tu camino.", perks: [] },
  ...REWARDS.map((r) => ({ ...r, perks: rewardPerks(r) })),
];

type Props = { streak: number; bestStreak: number };

// Mapa en zigzag con las metas de la racha y un marcador animado donde vas
export default function StreakPath({ streak, bestStreak }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const [width, setWidth] = useState(0);

  const pos = (i: number) => ({
    x: (i % 2 === 0 ? 0.25 : 0.75) * width,
    y: TOP + NODE / 2 + i * SPACING,
  });

  // Marcador: entre la última parada alcanzada y la siguiente, según los días que lleva
  let seg = 0;
  while (seg < STOPS.length - 1 && streak >= STOPS[seg + 1].day) seg++;
  const segFrom = STOPS[seg];
  const segTo = STOPS[seg + 1];
  const segT = segTo ? Math.max(0, Math.min(1, (streak - segFrom.day) / (segTo.day - segFrom.day))) : 0;

  const height = TOP + NODE + (STOPS.length - 1) * SPACING + 24;

  return (
    <View style={{ height }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <>
          {/* Camino de puntos entre paradas */}
          {STOPS.slice(0, -1).map((_, i) => {
            const a = pos(i);
            const b = pos(i + 1);
            const len = Math.hypot(b.x - a.x, b.y - a.y);
            const count = Math.floor((len - NODE) / DOT_GAP);
            const progress = i < seg ? 1 : i === seg ? segT : 0;
            return Array.from({ length: count }, (_, k) => {
              const t = (NODE / 2 + DOT_GAP * (k + 0.5)) / len;
              const on = t <= progress + 0.001;
              return (
                <View
                  key={`${i}-${k}`}
                  style={[
                    styles.dot,
                    { left: a.x + (b.x - a.x) * t - 4, top: a.y + (b.y - a.y) * t - 4 },
                    on ? { backgroundColor: colors.accent } : { backgroundColor: colors.border },
                  ]}
                />
              );
            });
          })}

          {/* Paradas */}
          {STOPS.map((s, i) => {
            const p = pos(i);
            const reached = streak >= s.day;
            const earned = bestStreak >= s.day;
            const left = i % 2 === 0;
            const status = reached ? `Día ${s.day}` : earned ? `Ganado · día ${s.day}` : `Faltan ${daysLabel(s.day - streak)}`;
            return (
              <Animated.View
                key={s.day}
                entering={FadeInDown.delay(150 + i * 70).springify().damping(14)}
                style={[styles.stop, { top: p.y - NODE / 2 }, left ? { left: p.x - NODE / 2 } : { right: width - p.x - NODE / 2 }, !left && styles.stopReverse]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${s.title}. ${status}. ${s.desc} ${s.perks.join(". ")}`}
                  onPress={() =>
                    showToast(
                      earned
                        ? `${s.title}: ${s.desc}`
                        : `Llega a ${daysLabel(s.day)} seguidos para ganar “${s.title}”${s.perks.length ? ` (${s.perks.join(", ")})` : ""}`,
                      3500
                    )
                  }
                  style={[styles.node, earned ? styles.nodeEarned : styles.nodeLocked, reached && styles.nodeLit]}
                >
                  <Ionicons name={earned ? s.icon : "lock-closed"} size={earned ? 28 : 22} color={earned ? colors.onAccent : colors.muted} />
                </Pressable>
                <View style={[styles.labels, !left && { alignItems: "flex-end" }]} importantForAccessibility="no-hide-descendants">
                  <Text style={[styles.title, !earned && { color: colors.muted }]} numberOfLines={2}>
                    {s.title}
                  </Text>
                  <Text style={styles.status}>{status}</Text>
                </View>
              </Animated.View>
            );
          })}

          <HereMarker
            x={pos(seg).x + (segTo ? (pos(seg + 1).x - pos(seg).x) * segT : 0)}
            y={pos(seg).y + (segTo ? (pos(seg + 1).y - pos(seg).y) * segT : 0)}
            atStop={segT === 0}
          />
        </>
      )}
    </View>
  );
}

// Flamita que flota sobre el camino donde vas
function HereMarker({ x, y, atStop }: { x: number; y: number; atStop: boolean }) {
  const styles = useStyles();
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const bob = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    bob.set(withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }), -1, true));
    return () => cancelAnimation(bob);
  }, [reduceMotion, bob]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -bob.get() * 6 }] }));
  const SIZE = 40;
  // Sobre una parada, el marcador se pone encima del círculo para no taparlo
  const top = atStop ? y - NODE / 2 - SIZE - 2 : y - SIZE / 2;

  return (
    <Animated.View
      entering={FadeInDown.delay(900).springify()}
      style={[styles.here, { left: x - SIZE / 2, top, width: SIZE, height: SIZE }, style]}
      importantForAccessibility="no-hide-descendants"
    >
      <Ionicons name="flame" size={22} color={colors.onAccent} />
    </Animated.View>
  );
}

const useStyles = makeStyles((colors) => ({
  dot: { position: "absolute", width: 8, height: 8, borderRadius: 4 },
  stop: { position: "absolute", flexDirection: "row", alignItems: "center", gap: 12, maxWidth: "75%" },
  stopReverse: { flexDirection: "row-reverse" },
  node: { width: NODE, height: NODE, borderRadius: NODE / 2, alignItems: "center", justifyContent: "center", borderWidth: 3 },
  nodeEarned: { backgroundColor: colors.accent, borderColor: colors.accent },
  nodeLocked: { backgroundColor: colors.surface, borderColor: colors.border },
  nodeLit: { borderColor: colors.text },
  labels: { flexShrink: 1, gap: 2 },
  title: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: colors.text },
  status: { fontFamily: "Inter_400Regular", fontSize: 13, color: colors.muted },
  here: {
    position: "absolute",
    borderRadius: 20,
    backgroundColor: colors.accent,
    borderWidth: 3,
    borderColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
}));
