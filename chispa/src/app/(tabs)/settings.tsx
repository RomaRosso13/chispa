import { useCallback, useState } from "react";
import { View, Text, Switch, Pressable, ScrollView, Alert, Linking, AppState, Platform } from "react-native";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useShallow } from "zustand/react/shallow";
import Constants from "expo-constants";
import DateTimePicker from "@react-native-community/datetimepicker";
import Screen from "@/components/Screen";
import Chip from "@/components/Chip";
import { categoryLabels } from "@/components/QuoteCard";
import { FEEDBACK_EMAIL, PRIVACY_URL } from "@/config";
import { openAdPrivacyOptions, useAds } from "@/ads/ads";
import { hasPermission, notificationsSupported, requestPermission } from "@/lib/notifications";
import { showToast } from "@/lib/toast";
import { useApp, type Category } from "@/store/app";
import { APP_NAME, makeStyles, useColors, type ThemePreference } from "@/theme";

const DAYS = [
  { short: "L", name: "Lunes" },
  { short: "M", name: "Martes" },
  { short: "X", name: "Miércoles" },
  { short: "J", name: "Jueves" },
  { short: "V", name: "Viernes" },
  { short: "S", name: "Sábado" },
  { short: "D", name: "Domingo" },
];
const CATEGORIES = Object.entries(categoryLabels).map(([id, label]) => ({ id: id as Category, label }));

const THEMES: { id: ThemePreference; label: string }[] = [
  { id: "system", label: "Sistema" },
  { id: "light", label: "Claro" },
  { id: "dark", label: "Oscuro" },
];

const VERSION = Constants.expoConfig?.version ?? "";
const ANDROID_PACKAGE = Constants.expoConfig?.android?.package;

const pad = (n: number) => String(n).padStart(2, "0");

// Siempre queda al menos un elemento seleccionado
function toggleIn<T>(list: T[], item: T): T[] {
  if (list.includes(item)) return list.length > 1 ? list.filter((x) => x !== item) : list;
  return [...list, item];
}

function openUrl(url: string, fallback?: string) {
  Linking.openURL(url).catch(() => {
    if (fallback) Linking.openURL(fallback).catch(() => showToast("No se pudo abrir el enlace"));
    else showToast("No se pudo abrir el enlace");
  });
}

const openSettings = () => Linking.openSettings().catch(() => showToast("No se pudieron abrir los ajustes"));

// Revisa el permiso del sistema al entrar a la pantalla y al volver a la app
function useNotificationPermission() {
  const [granted, setGranted] = useState<boolean | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!notificationsSupported) return;
      let alive = true;
      const check = () => hasPermission().then((ok) => alive && setGranted(ok));
      check();
      const sub = AppState.addEventListener("change", (s) => s === "active" && check());
      return () => {
        alive = false;
        sub.remove();
      };
    }, [])
  );

  return [granted, setGranted] as const;
}

function LinkRow({ icon, label, onPress, divider }: { icon: React.ComponentProps<typeof Ionicons>["name"]; label: string; onPress: () => void; divider?: boolean }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      style={({ pressed }) => [styles.row, styles.linkRow, divider && styles.divider, pressed && styles.pressed]}
    >
      <Ionicons name={icon} size={20} color={colors.accent} />
      <Text style={[styles.label, { flex: 1 }]}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

export default function Settings() {
  const styles = useStyles();
  const colors = useColors();
  const { notifEnabled, hour, minute, days, categories, setSettings, streakReminder, reminderHour, reminderMinute } = useApp(
    useShallow((s) => ({
      notifEnabled: s.notifEnabled,
      hour: s.hour,
      minute: s.minute,
      days: s.days,
      categories: s.categories,
      setSettings: s.setSettings,
      streakReminder: s.streakReminder,
      reminderHour: s.reminderHour,
      reminderMinute: s.reminderMinute,
    }))
  );
  const theme = useApp((s) => s.theme);
  const setTheme = useApp((s) => s.setTheme);
  const [picker, setPicker] = useState<"daily" | "reminder" | null>(null);
  const [granted, setGranted] = useNotificationPermission();
  const blocked = notifEnabled && granted === false;

  const onToggleNotifications = async (v: boolean) => {
    if (!v) return setSettings({ notifEnabled: false });
    const ok = await requestPermission();
    setSettings({ notifEnabled: ok });
    if (notificationsSupported) setGranted(ok);
    if (!ok) {
      Alert.alert(
        "Notificaciones desactivadas",
        "Para recibir tu frase diaria, permite las notificaciones en los ajustes del teléfono.",
        [{ text: "Ahora no" }, { text: "Abrir ajustes", onPress: openSettings }]
      );
    }
  };

  const adPrivacyRequired = useAds((s) => s.privacyOptionsRequired);

  const aboutLinks = [
    Platform.OS === "android" && ANDROID_PACKAGE
      ? {
          icon: "star-outline" as const,
          label: `Califica ${APP_NAME}`,
          onPress: () =>
            openUrl(`market://details?id=${ANDROID_PACKAGE}`, `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}`),
        }
      : null,
    FEEDBACK_EMAIL
      ? {
          icon: "mail-outline" as const,
          label: "Enviar comentarios",
          onPress: () => openUrl(`mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(`${APP_NAME} ${VERSION}`)}`),
        }
      : null,
    PRIVACY_URL
      ? { icon: "shield-checkmark-outline" as const, label: "Política de privacidad", onPress: () => openUrl(PRIVACY_URL) }
      : null,
      adPrivacyRequired
      ? {
          icon: "options-outline" as const,
          label: "Privacidad de los anuncios",
          onPress: () => openAdPrivacyOptions().catch(() => showToast("No se pudo abrir el formulario")),
        }
      : null,
].filter((x) => x !== null);

  return (
    <Screen title="Ajustes">
      <ScrollView contentContainerStyle={{ gap: 8, paddingBottom: 24 }}>
        <Text style={styles.section} accessibilityRole="header">
          Notificaciones
        </Text>

        {blocked && (
          <View style={[styles.card, styles.pad, styles.warning]}>
            <View style={styles.warningHead}>
              <Ionicons name="notifications-off-outline" size={20} color={colors.accent} />
              <Text style={[styles.label, { flex: 1 }]}>Notificaciones bloqueadas</Text>
            </View>
            <Text style={styles.help}>
              El permiso está desactivado en tu teléfono, así que no recibirás tu frase diaria.
            </Text>
            <Pressable accessibilityRole="button" onPress={openSettings} style={styles.warningBtn}>
              <Text style={styles.warningBtnText}>Abrir ajustes del teléfono</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>Frase diaria</Text>
            <Switch
              accessibilityLabel="Frase diaria"
              value={notifEnabled}
              onValueChange={onToggleNotifications}
              trackColor={{ false: colors.border, true: colors.accent }}
              thumbColor={colors.onAccent}
            />
          </View>
          <View style={[styles.row, styles.divider]}>
            <Text style={styles.label}>Hora de la frase</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Hora de la notificación: ${pad(hour)}:${pad(minute)}. Cambiar`}
              onPress={() => setPicker("daily")}
              style={styles.timeBtn}
            >
              <Text style={styles.time}>
                {pad(hour)}:{pad(minute)}
              </Text>
            </Pressable>
          </View>
          <View style={[styles.row, styles.divider]}>
            <Text style={[styles.label, { flex: 1 }]}>Recordatorio de racha</Text>
            <Switch
              accessibilityLabel="Recordatorio de racha"
              value={streakReminder}
              disabled={!notifEnabled}
              onValueChange={(v) => setSettings({ streakReminder: v })}
              trackColor={{ false: colors.border, true: colors.accent }}
              thumbColor={colors.onAccent}
            />
          </View>
          {streakReminder && (
            <View style={[styles.row, styles.divider]}>
              <Text style={styles.label}>Hora del recordatorio</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Hora del recordatorio de racha: ${pad(reminderHour)}:${pad(reminderMinute)}. Cambiar`}
                onPress={() => setPicker("reminder")}
                style={styles.timeBtn}
              >
                <Text style={styles.time}>
                  {pad(reminderHour)}:{pad(reminderMinute)}
                </Text>
              </Pressable>
            </View>
          )}
          <Text style={[styles.help, styles.cardFoot]}>
            {notifEnabled
              ? "El recordatorio solo llega si ese día todavía no has abierto la app."
              : "Activa la frase diaria para recibir notificaciones."}
          </Text>
        </View>

        {picker && (
          <DateTimePicker
            value={picker === "daily" ? new Date(2000, 0, 1, hour, minute) : new Date(2000, 0, 1, reminderHour, reminderMinute)}
            mode="time"
            is24Hour
            onChange={(e, date) => {
              const which = picker;
              setPicker(null);
              if (e.type !== "set" || !date) return;
              if (which === "daily") setSettings({ hour: date.getHours(), minute: date.getMinutes() });
              else setSettings({ reminderHour: date.getHours(), reminderMinute: date.getMinutes() });
            }}
          />
        )}

        <View style={[styles.card, styles.pad]}>
          <Text style={styles.label}>Días</Text>
          <View style={styles.daysRow}>
            {DAYS.map((d, i) => (
              <Chip
                key={d.name}
                round
                label={d.short}
                accessibilityLabel={d.name}
                selected={days.includes(i)}
                onPress={() => setSettings({ days: toggleIn(days, i) })}
              />
            ))}
          </View>
          <Text style={styles.help}>Debe quedar al menos un día seleccionado.</Text>
        </View>

        <Text style={styles.section} accessibilityRole="header">
          Contenido
        </Text>
        <View style={[styles.card, styles.pad]}>
          <Text style={styles.label}>Categorías de frases</Text>
          <View style={styles.wrap}>
            {CATEGORIES.map((c) => (
              <Chip
                key={c.id}
                label={c.label}
                selected={categories.includes(c.id)}
                onPress={() => setSettings({ categories: toggleIn(categories, c.id) })}
              />
            ))}
          </View>
        </View>

        <Text style={styles.section} accessibilityRole="header">
          Apariencia
        </Text>
        <View style={[styles.card, styles.pad]}>
          <Text style={styles.label}>Tema</Text>
          <View style={styles.wrap} accessibilityRole="radiogroup">
            {THEMES.map((t) => (
              <Chip key={t.id} label={t.label} selected={theme === t.id} onPress={() => setTheme(t.id)} />
            ))}
          </View>
          {theme === "system" && <Text style={styles.help}>Sigue el modo claro u oscuro de tu teléfono.</Text>}
        </View>

        <Text style={styles.section} accessibilityRole="header">
          Acerca de
        </Text>
        {aboutLinks.length > 0 && (
          <View style={styles.card}>
            {aboutLinks.map((l, i) => (
              <LinkRow key={l.label} icon={l.icon} label={l.label} onPress={l.onPress} divider={i > 0} />
            ))}
          </View>
        )}
        <Text style={styles.version}>
          {APP_NAME} {VERSION}
        </Text>
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  section: { fontFamily: "Inter_600SemiBold", fontSize: 13, color: colors.muted, textTransform: "uppercase", letterSpacing: 0.8, marginTop: 12, marginHorizontal: 8 },
  card: { backgroundColor: colors.surface, borderRadius: 20, paddingHorizontal: 16 },
  pad: { paddingVertical: 12, gap: 10 },
  cardFoot: { paddingBottom: 14 },
  row: { minHeight: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  label: { fontFamily: "Inter_400Regular", fontSize: 16, color: colors.text },
  help: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 18, color: colors.muted },
  timeBtn: { minHeight: 44, minWidth: 44, justifyContent: "center", alignItems: "flex-end" },
  time: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: colors.accent },
  daysRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 8 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  linkRow: { justifyContent: "flex-start" },
  pressed: { opacity: 0.7 },
  warning: { borderWidth: 1, borderColor: colors.accent },
  warningHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  warningBtn: { minHeight: 44, alignSelf: "flex-start", justifyContent: "center" },
  warningBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: colors.accent },
  version: { fontFamily: "Inter_400Regular", fontSize: 13, color: colors.muted, textAlign: "center", marginTop: 16 },
}));
