import { AccessibilityInfo } from "react-native";
import { create } from "zustand";

type ToastState = { message: string | null; id: number };

export const useToast = create<ToastState>(() => ({ message: null, id: 0 }));

let timer: ReturnType<typeof setTimeout> | undefined;

// Muestra un aviso breve al pie de la pantalla (lo dibuja <Toast /> en el layout raíz)
export function showToast(message: string, ms = 2000) {
  clearTimeout(timer);
  useToast.setState((s) => ({ message, id: s.id + 1 }));
  AccessibilityInfo.announceForAccessibility(message);
  timer = setTimeout(() => useToast.setState({ message: null }), ms);
}
