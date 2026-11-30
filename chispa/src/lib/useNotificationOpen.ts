import { useEffect } from "react";
import { router } from "expo-router";
import * as Notifications from "expo-notifications";
import { notificationsSupported } from "@/lib/notifications";

// Al tocar la notificación diaria, abre la pestaña "Hoy" con la frase de ese día.
// También funciona si la app estaba cerrada (la respuesta queda guardada hasta que se limpia).
function useNotificationOpenNative() {
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const day = response.notification.request.content.data?.day;
    router.navigate(typeof day === "number" ? { pathname: "/", params: { day: String(day) } } : "/");
    Notifications.clearLastNotificationResponse();
  }, [response]);
}

export const useNotificationOpen = notificationsSupported ? useNotificationOpenNative : () => {};
