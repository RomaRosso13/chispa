import mobileAds, {
  AdsConsent,
  AdsConsentPrivacyOptionsRequirementStatus,
  MaxAdContentRating,
  type AdsConsentInfo,
} from "react-native-google-mobile-ads";
import { create } from "zustand";
import { adsSupported } from "@/ads/config";

type AdsState = {
  ready: boolean; // ya se puede pedir anuncios (hay consentimiento y el SDK está iniciado)
  privacyOptionsRequired: boolean; // mostrar "Privacidad de los anuncios" en Ajustes
};

export const useAds = create<AdsState>(() => ({ ready: false, privacyOptionsRequired: false }));

let started = false;

function applyConsent(info: AdsConsentInfo) {
  useAds.setState({
    privacyOptionsRequired: info.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED,
  });
  return info.canRequestAds;
}

async function startSdk() {
  // Contenido apto para todo público; la app no está dirigida a menores
  await mobileAds().setRequestConfiguration({
    maxAdContentRating: MaxAdContentRating.PG,
    tagForChildDirectedTreatment: false,
    tagForUnderAgeOfConsent: false,
  });
  await mobileAds().initialize();
  useAds.setState({ ready: true });
}

// Pide el consentimiento (solo aparece donde la ley lo exige, p. ej. Europa) y luego inicia los anuncios.
// Se llama una vez, después del onboarding.
export async function initAds() {
  if (!adsSupported || started) return;
  started = true;
  try {
    const info = await AdsConsent.gatherConsent();
    if (applyConsent(info)) await startSdk();
  } catch (e) {
    console.warn("Consentimiento de anuncios:", e);
    // Si el formulario falla, se usa el consentimiento que ya existiera
    try {
      const info = await AdsConsent.getConsentInfo();
      if (applyConsent(info)) await startSdk();
    } catch (err) {
      console.warn("No se pudieron iniciar los anuncios:", err);
    }
  }
}

// Formulario para cambiar las opciones de privacidad de los anuncios (desde Ajustes)
export async function openAdPrivacyOptions() {
  const info = await AdsConsent.showPrivacyOptionsForm();
  if (applyConsent(info) && !useAds.getState().ready) await startSdk();
}
