import { Platform } from "react-native";
import { TestIds } from "react-native-google-mobile-ads";

// IDs de los bloques de anuncios de AdMob (formato ca-app-pub-XXXXXXXXXXXXXXXX/YYYYYYYYYY).
// TODO AdMob: pega aquí los IDs reales cuando crees los bloques en admob.google.com.
// Mientras estén vacíos, la versión de producción NO muestra anuncios (la de desarrollo usa anuncios de prueba).
// El ID de la APP (con "~") va en app.json, en el plugin react-native-google-mobile-ads.
const PRODUCTION_UNITS = {
  rewarded: "",
  banner: "",
};

export const adsSupported = Platform.OS === "android" || Platform.OS === "ios";

// En desarrollo siempre se usan los anuncios de prueba de Google.
// Nunca toques los anuncios reales de tu propia app: Google puede suspender la cuenta.
export const AD_UNITS = {
  rewarded: adsSupported ? (__DEV__ ? TestIds.REWARDED : PRODUCTION_UNITS.rewarded || null) : null,
  banner: adsSupported ? (__DEV__ ? TestIds.ADAPTIVE_BANNER : PRODUCTION_UNITS.banner || null) : null,
};
