import { useState } from "react";
import { View } from "react-native";
import { BannerAd, BannerAdSize } from "react-native-google-mobile-ads";
import { useAds } from "@/ads/ads";
import { AD_UNITS } from "@/ads/config";

// Banner pequeño al pie de la pantalla. No ocupa espacio si no hay anuncio.
export default function AdBanner() {
  const ready = useAds((s) => s.ready);
  const [failed, setFailed] = useState(false);
  if (!ready || !AD_UNITS.banner || failed) return null;

  return (
    <View style={{ alignItems: "center", marginHorizontal: -16 }} accessibilityLabel="Anuncio">
      <BannerAd unitId={AD_UNITS.banner} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} onAdFailedToLoad={() => setFailed(true)} />
    </View>
  );
}
