import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { dayIndex } from "@/lib/daily";
import { dailyFor } from "@/lib/pool";
import { streakReminderContent } from "@/lib/streak";
import { useApp } from "@/store/app";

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

// Las sincronizaciones se encadenan para que dos llamadas seguidas no se mezclen
let queue: Promise<void> = Promise.resolve();

export function syncNotifications() {
  queue = queue.then(doSync).catch((e) => console.warn("No se pudieron programar las notificaciones:", e));
  return queue;
}

async function doSync() {
  if (!supported) return;
  await Notifications.cancelAllScheduledNotificationsAsync();

  const s = useApp.getState();
  if (!s.notifEnabled || !(await hasPermission())) return;
  await ensureChannel();

  const now = new Date();

  for (let i = 0; i < HORIZON_DAYS; i++) {
    const when = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, s.hour, s.minute, 0);
    if (when <= now) continue;
    if (!s.days.includes((when.getDay() + 6) % 7)) continue; // 0 = lunes

    const day = dayIndex(when);
    const { quote, occasion } = dailyFor(day, s);
    await Notifications.scheduleNotificationAsync({
      identifier: `daily-${day}`,
      content: { title: occasion?.greeting ?? "Tu frase de hoy", body: quote.text, data: { day } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: channelId() },
    });
  }

  await scheduleStreakReminder(now);
}

// Un solo aviso: hoy si aún no se abrió la app, o mañana si ya se abrió.
// Al abrir la app se vuelve a calcular, así que nunca llega si ese día ya entraste.
async function scheduleStreakReminder(now: Date) {
  const s = useApp.getState();
  if (!s.streakReminder || s.lastVisit == null) return;
  const today = dayIndex(now);
  const offset = s.lastVisit === today ? 1 : 0;
  const content = streakReminderContent(s, today + offset);
  if (!content) return;
  const when = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, s.reminderHour, s.reminderMinute, 0);
  if (when <= now) return;
  await Notifications.scheduleNotificationAsync({
    identifier: "streak-reminder",
    content: { ...content, data: { type: "streak" } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: channelId() },
  });
}
