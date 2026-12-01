import { useState } from "react";
import { View, Text, Pressable, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import DateTimePicker from "@react-native-community/datetimepicker";
import QuoteCard from "@/components/QuoteCard";
import Chip from "@/components/Chip";
import StreakFlame from "@/components/streak/StreakFlame";
import { QUOTES } from "@/data/quotes";
import { requestPermission } from "@/lib/notifications";
import { useApp } from "@/store/app";
import { images } from "@/data/images";
import { REWARDS } from "@/lib/streak";
import { makeStyles, useColors } from "@/theme";

const sample = QUOTES[0];
const PRESETS = [7, 8, 9];
const STEPS = 3;
const PREVIEW_REWARDS = REWARDS.filter((r) => [3, 7, 30].includes(r.day));
const pad = (n: number) => String(n).padStart(2, "0");

function Dots({ step }: { step: number }) {
  const styles = useStyles();
  return (
    <View style={styles.dots} accessible accessibilityLabel={`Paso ${step + 1} de ${STEPS}`}>
      {Array.from({ length: STEPS }, (_, i) => (
        <View key={i} style={[styles.dot, i === step && styles.dotActive]} />
      ))}
    </View>
  );
}

export default function Onboarding() {
  const styles = useStyles();
  const colors = useColors();
  const [step, setStep] = useState(0);
  const [showPicker, setShowPicker] = useState(false);
  const hour = useApp((s) => s.hour);
  const minute = useApp((s) => s.minute);
  const setSettings = useApp((s) => s.setSettings);
  const setOnboarded = useApp((s) => s.setOnboarded);

  const finish = async (enable: boolean) => {
    const ok = enable ? await requestPermission() : false;
    setSettings({ notifEnabled: ok });
    setOnboarded(true); // el layout redirige solo a las tabs
  };

  return (
    <SafeAreaView style={styles.root}>
      {step === 0 ? (
        <View style={styles.body}>
          <View style={styles.preview}>
            <QuoteCard quote={sample} image={images[0]} />
          </View>
          <View>
            <Text style={styles.title} accessibilityRole="header" maxFontSizeMultiplier={1.3}>Una frase. Cada día.</Text>
            <Text style={styles.text}>
              Cada mañana combinamos una frase con una imagen distinta para que empieces el día con ánimo.
            </Text>
          </View>
          <View style={styles.footer}>
            <Dots step={0} />
            <Pressable accessibilityRole="button" onPress={() => setStep(1)} style={[styles.btn, styles.btnFilled]}>
              <Text style={styles.btnFilledText}>Continuar</Text>
            </Pressable>
          </View>
        </View>
      ) : step === 1 ? (
        <View style={styles.body}>
          <View style={styles.flame}>
            <StreakFlame streak={7} />
          </View>
          <View>
            <Text style={styles.title} accessibilityRole="header" maxFontSizeMultiplier={1.3}>Enciende tu racha</Text>
            <Text style={styles.text}>
              Cada día que abres Chispa tu flama crece. Mantén la racha y gana premios en el camino.
            </Text>
          </View>
          <View style={styles.rewards}>
            {PREVIEW_REWARDS.map((r) => (
              <View key={r.day} style={styles.reward} accessible accessibilityLabel={`${r.day} días: ${r.title}`}>
                <View style={styles.rewardIcon}>
                  <Ionicons name={r.icon} size={22} color={colors.onAccent} />
                </View>
                <Text style={styles.rewardDay} maxFontSizeMultiplier={1.3}>{r.day} días</Text>
                <Text style={styles.rewardTitle} numberOfLines={2} maxFontSizeMultiplier={1.3}>{r.title}</Text>
              </View>
            ))}
          </View>
          <View style={styles.footer}>
            <Dots step={1} />
            <Pressable accessibilityRole="button" onPress={() => setStep(2)} style={[styles.btn, styles.btnFilled]}>
              <Text style={styles.btnFilledText}>Continuar</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.body}>
          <View>
            <Text style={styles.title} accessibilityRole="header" maxFontSizeMultiplier={1.3}>¿A qué hora la recibes?</Text>
            <Text style={styles.text}>Elige la hora de tu notificación diaria. Puedes cambiarla después en Ajustes.</Text>
          </View>

          <View style={styles.timeCard}>
            <Text style={styles.time} maxFontSizeMultiplier={1.2}>{pad(hour)}:{pad(minute)}</Text>
          </View>

          <View style={styles.chips}>
            {PRESETS.map((h) => (
              <Chip
                key={h}
                label={`${pad(h)}:00`}
                selected={hour === h && minute === 0}
                onPress={() => setSettings({ hour: h, minute: 0 })}
              />
            ))}
            {Platform.OS !== "web" && (
              <Chip
                label="Otra hora"
                selected={!(PRESETS.includes(hour) && minute === 0)}
                onPress={() => setShowPicker(true)}
              />
            )}
          </View>

          {showPicker && (
            <DateTimePicker
              value={new Date(2000, 0, 1, hour, minute)}
              mode="time"
              is24Hour
              onChange={(e, date) => {
                setShowPicker(false);
                if (e.type === "set" && date) setSettings({ hour: date.getHours(), minute: date.getMinutes() });
              }}
            />
          )}

          <Text style={styles.hint}>También te avisaremos si tu racha está por apagarse. Android te pedirá permiso para enviar notificaciones.</Text>

          <View style={styles.footer}>
            <Dots step={2} />
            <Pressable accessibilityRole="button" onPress={() => finish(true)} style={[styles.btn, styles.btnFilled]}>
              <Text style={styles.btnFilledText}>Activar notificaciones</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => finish(false)} style={styles.btn}>
              <Text style={styles.skip}>Ahora no</Text>
            </Pressable>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, paddingHorizontal: 24, paddingTop: 32, paddingBottom: 24, gap: 24 },
  preview: { height: 340 },
  title: { fontFamily: "Fraunces_600SemiBold", fontSize: 34, lineHeight: 39, color: colors.text, marginBottom: 12 },
  text: { fontFamily: "Inter_400Regular", fontSize: 16, lineHeight: 24, color: colors.muted },
  timeCard: { backgroundColor: colors.surface, borderRadius: 24, padding: 32, alignItems: "center" },
  time: { fontFamily: "Fraunces_600SemiBold", fontSize: 64, color: colors.accent },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  hint: { fontFamily: "Inter_400Regular", fontSize: 14, color: colors.muted },
  footer: { marginTop: "auto", alignItems: "center", gap: 12 },
  dots: { flexDirection: "row", gap: 8, marginBottom: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotActive: { width: 24, backgroundColor: colors.accent },
  btn: { width: "100%", minHeight: 56, paddingVertical: 8, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  btnFilled: { backgroundColor: colors.accent },
  btnFilledText: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: colors.onAccent },
  skip: { fontFamily: "Inter_500Medium", fontSize: 15, color: colors.muted },
  flame: { alignItems: "center", justifyContent: "center", minHeight: 200 },
  rewards: { flexDirection: "row", gap: 10 },
  reward: { flex: 1, alignItems: "center", gap: 6, backgroundColor: colors.surface, borderRadius: 20, paddingVertical: 14, paddingHorizontal: 8 },
  rewardIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" },
  rewardDay: { fontFamily: "Inter_600SemiBold", fontSize: 13, color: colors.accent },
  rewardTitle: { fontFamily: "Inter_500Medium", fontSize: 13, color: colors.text, textAlign: "center" },
}));