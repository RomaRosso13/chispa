import { useEffect } from "react";
import { AppState } from "react-native";
import { useApp, useHydrated } from "@/store/app";
import { syncNotifications } from "@/lib/notifications";

export function useNotificationSync() {
  const ready = useHydrated();
  const enabled = useApp((s) => s.notifEnabled);
  const hour = useApp((s) => s.hour);
  const minute = useApp((s) => s.minute);
  const days = useApp((s) => s.days);
  const categories = useApp((s) => s.categories);

  // Esperar a que el store lea los datos guardados antes de programar nada
  useEffect(() => {
    if (ready) syncNotifications();
  }, [ready, enabled, hour, minute, days, categories]);

  // Al volver a la app se renueva la ventana de 30 días
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active" && useApp.persist.hasHydrated()) syncNotifications();
    });
    return () => sub.remove();
  }, []);
}