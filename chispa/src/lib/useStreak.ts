import { useEffect } from "react";
import { haptic } from "@/lib/haptics";
import { daysLabel, rewardFor } from "@/lib/streak";
import { showToast } from "@/lib/toast";
import { useToday } from "@/lib/useToday";
import { useApp } from "@/store/app";

// Cuenta la visita de hoy (al abrir la app o al pasar la medianoche con la app abierta).
// Un premio nuevo se celebra con <RewardModal />; si se vuelve a llegar a una meta ya ganada, solo se avisa.
export function useStreak() {
  const today = useToday();
  const recordVisit = useApp((s) => s.recordVisit);

  useEffect(() => {
    const streak = recordVisit(today);
    if (streak && rewardFor(streak) && useApp.getState().pendingReward !== streak) {
      haptic.success();
      showToast(`¡${daysLabel(streak)} seguidos otra vez! Sigue así`, 3000);
    }
  }, [today, recordVisit]);
}
