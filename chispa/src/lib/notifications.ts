import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { getDailyByIndex, dayIndex } from "@/lib/daily";
import { getPool } from "@/lib/pool";
import { useApp } from "@/store/app";
import { images } from "@/data/images";

const CHANNEL = "daily";
const HORIZON_DAYS = 30;
export const notificationsSupported = Platform.OS === "android" || Platform.OS === "ios";
const supported = notificationsSupported;

if (supported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

let channelOk = false;

async function ensureChannel() {
  if (Platform.OS !== "android") return;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: "Frase diaria",
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#FFF2A33A",
    });
    channelOk = true;
  } catch (e) {
    channelOk = false;
    console.warn("No se pudo crear el canal:", e);
  }
}

export const channelId = () => (channelOk ? CHANNEL : undefined);

export async function hasPermission() {
  if (!supported) return false;
  const { status } = await Notifications.getPermissionsAsync();
  return status === "granted";
}

// Android 13+ muestra el permiso solo si ya existe un canal, por eso se crea primero
export async function requestPermission() {
  if (!supported) return true; // en web no hay notificaciones: no bloquea el interruptor
  await ensureChannel();
  if (await hasPermission()) return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
}

export async function syncNotifications() {
  if (!supported) return;
  await Notifications.cancelAllScheduledNotificationsAsync();

  const s = useApp.getState();
  if (!s.notifEnabled || !(await hasPermission())) return;
  await ensureChannel();

  const pool = getPool(s.categories);
  const now = new Date();

  for (let i = 0; i < HORIZON_DAYS; i++) {
    const when = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, s.hour, s.minute, 0);
    if (when <= now) continue;
    if (!s.days.includes((when.getDay() + 6) % 7)) continue; // 0 = lunes

    const { quote } = getDailyByIndex(pool, images, dayIndex(when));
    await Notifications.scheduleNotificationAsync({
      identifier: `daily-${dayIndex(when)}`,
      content: { title: "Tu frase de hoy", body: quote.text, data: { day: dayIndex(when) } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: channelId() },
    });
  }
}