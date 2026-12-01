import { useEffect } from "react";
import { Modal, View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  FadeIn,
  ZoomIn,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
} from "react-native-reanimated";
import { haptic } from "@/lib/haptics";
import { rewardFor, rewardPerks } from "@/lib/streak";
import { useApp } from "@/store/app";
import { makeStyles, useColors } from "@/theme";

const SPARKLES = [
  { top: -6, left: -10, size: 22, delay: 300 },
  { top: 10, right: -16, size: 18, delay: 450 },
  { bottom: -4, left: 4, size: 16, delay: 600 },
  { bottom: 6, right: -6, size: 24, delay: 380 },
];

// Celebración al ganar un premio nuevo del camino
export default function RewardModal() {
  const styles = useStyles();
  const colors = useColors();
  const pending = useApp((s) => s.pendingReward);
  const clear = useApp((s) => s.clearReward);
  const reward = pending != null ? rewardFor(pending) : undefined;
  const reduceMotion = useReducedMotion();
  const spin = useSharedValue(0);

  useEffect(() => {
    if (!reward) return;
    haptic.success();
    if (reduceMotion) return;
    spin.set(withRepeat(withTiming(1, { duration: 6000, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(spin);
  }, [reward, reduceMotion, spin]);

  const rays = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.get() * 360}deg` }] }));

  if (!reward) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={clear} statusBarTranslucent navigationBarTranslucent>
      <View style={styles.backdrop}>
        <Animated.View entering={ZoomIn.springify().damping(14)} style={styles.card} accessibilityViewIsModal>
          <View style={styles.badgeArea}>
            <Animated.View style={[styles.rays, rays]}>
              {Array.from({ length: 8 }, (_, i) => (
                <View key={i} style={[styles.ray, { transform: [{ rotate: `${i * 45}deg` }] }]} />
              ))}
            </Animated.View>
            <Animated.View entering={ZoomIn.delay(150).springify().damping(8)} style={styles.badge}>
              <Ionicons name={reward.icon} size={56} color={colors.onAccent} />
            </Animated.View>
            {SPARKLES.map(({ delay, size, ...p }, i) => (
              <Animated.View key={i} entering={FadeIn.delay(delay)} style={[styles.sparkle, p]}>
                <Ionicons name="sparkles" size={size} color={colors.accent} />
              </Animated.View>
            ))}
          </View>

          <Text style={styles.kicker}>¡Nuevo premio!</Text>
          <Text style={styles.title} accessibilityRole="header">
            {reward.title}
          </Text>
          <Text style={styles.day}>{reward.day} días seguidos</Text>
          <Text style={styles.desc}>{reward.desc}</Text>
          <View style={styles.perks}>
            {rewardPerks(reward).map((perk) => (
              <View key={perk} style={styles.perk}>
                <Ionicons name="gift-outline" size={16} color={colors.accent} />
                <Text style={styles.perkText}>{perk}</Text>
              </View>
            ))}
          </View>

          <Pressable accessibilityRole="button" onPress={clear} style={({ pressed }) => [styles.btn, pressed && { opacity: 0.85 }]}>
            <Text style={styles.btnText}>¡Genial!</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((colors) => ({
  backdrop: { flex: 1, backgroundColor: colors.backdrop, alignItems: "center", justifyContent: "center", padding: 24 },
  card: { width: "100%", maxWidth: 360, backgroundColor: colors.surface, borderRadius: 28, padding: 24, alignItems: "center" },
  badgeArea: { width: 180, height: 180, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  rays: { position: "absolute", width: 180, height: 180, alignItems: "center", justifyContent: "center" },
  ray: { position: "absolute", width: 10, height: 180, borderRadius: 5, backgroundColor: colors.accent, opacity: 0.14 },
  badge: { width: 116, height: 116, borderRadius: 58, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center", borderWidth: 4, borderColor: colors.surface },
  sparkle: { position: "absolute" },
  kicker: { fontFamily: "Inter_600SemiBold", fontSize: 13, color: colors.accent, textTransform: "uppercase", letterSpacing: 1 },
  title: { fontFamily: "Fraunces_600SemiBold", fontSize: 28, color: colors.text, textAlign: "center", marginTop: 6 },
  day: { fontFamily: "Inter_500Medium", fontSize: 14, color: colors.muted, marginTop: 4 },
  desc: { fontFamily: "Inter_400Regular", fontSize: 16, lineHeight: 23, color: colors.text, textAlign: "center", marginTop: 12 },
  perks: { alignSelf: "stretch", gap: 8, marginTop: 14, padding: 12, borderRadius: 16, backgroundColor: colors.divider },
  perk: { flexDirection: "row", alignItems: "center", gap: 8 },
  perkText: { fontFamily: "Inter_500Medium", fontSize: 14, color: colors.text, flexShrink: 1 },
  btn: { alignSelf: "stretch", minHeight: 52, borderRadius: 26, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center", marginTop: 20 },
  btnText: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: colors.onAccent },
}));
