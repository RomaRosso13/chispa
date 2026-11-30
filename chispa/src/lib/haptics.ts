import { Platform } from "react-native";
import * as Haptics from "expo-haptics";

const enabled = Platform.OS === "android" || Platform.OS === "ios";
const ignore = () => {};

// Vibraciones cortas de respuesta. Nunca lanzan error (p. ej. si el teléfono no tiene motor háptico).
export const haptic = {
  light() {
    if (enabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(ignore);
  },
  select() {
    if (enabled) Haptics.selectionAsync().catch(ignore);
  },
  success() {
    if (enabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore);
  },
};
