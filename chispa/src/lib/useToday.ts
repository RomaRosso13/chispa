import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { dayIndex } from "@/lib/daily";

// Devuelve el índice del día local y se actualiza cuando cambia
export function useToday() {
  const [today, setToday] = useState(dayIndex());

  useEffect(() => {
    const refresh = () => setToday(dayIndex()); // si el día es el mismo, no re-renderiza
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") refresh();
    });
    const timer = setInterval(refresh, 60_000); // por si queda abierta pasada la medianoche
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, []);

  return today;
}