import { useEffect, useRef } from "react";
import { useRewardedAd } from "react-native-google-mobile-ads";
import { useAds } from "@/ads/ads";
import { AD_UNITS } from "@/ads/config";
import { showToast } from "@/lib/toast";

// Anuncio recompensado: el usuario decide verlo y recibe un premio al terminarlo.
// `enabled` evita cargar anuncios cuando no se van a ofrecer.
export function useRewarded(enabled: boolean, onReward: () => void) {
  const ready = useAds((s) => s.ready);
  const ad = useRewardedAd({ adUnitId: AD_UNITS.rewarded, autoLoad: ready && enabled });

  // Entregar el premio una sola vez por anuncio visto
  const rewarded = useRef(false);
  const onRewardRef = useRef(onReward);
  useEffect(() => {
    onRewardRef.current = onReward;
  }, [onReward]);
  useEffect(() => {
    if (ad.earnedReward && !rewarded.current) {
      rewarded.current = true;
      onRewardRef.current();
    }
    if (!ad.earnedReward) rewarded.current = false;
  }, [ad.earnedReward]);

  const supported = ready && !!AD_UNITS.rewarded;
  const loaded = ad.status === "loaded";

  const show = () => {
    if (loaded) ad.show();
    else showToast("El anuncio aún no está listo. Intenta en un momento");
  };

  return { supported, loaded, loading: ad.status === "loading", show };
}
