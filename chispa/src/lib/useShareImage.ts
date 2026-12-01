import { useRef, useState } from "react";
import { Alert, type View } from "react-native";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";

// Captura una tarjeta como PNG y abre el diálogo de compartir del sistema.
// Mientras `capturing` es true, la tarjeta debe dibujarse en su versión "plana" con marca de agua.
export function useShareImage() {
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  const [capturing, setCapturing] = useState(false);

  const share = async () => {
    if (capturing) return;
    try {
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert("No disponible", "Compartir no está disponible en este dispositivo.");
        return;
      }
      setCapturing(true);
      await new Promise((r) => setTimeout(r, 150)); // deja que se pinte la versión plana
      const uri = await captureRef(ref, { format: "png", quality: 1 });
      await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: "Compartir frase" });
    } catch (e) {
      Alert.alert("No se pudo compartir", String(e));
    } finally {
      setCapturing(false);
    }
  };

  return { ref, capturing, share };
}
