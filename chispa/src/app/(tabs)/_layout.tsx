import { useEffect } from "react";
import type { ColorValue } from "react-native";
import { Tabs } from "expo-router";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useNotificationOpen } from "@/lib/useNotificationOpen";
import { useStreak } from "@/lib/useStreak";
import RewardModal from "@/components/streak/RewardModal";
import { initAds } from "@/ads/ads";
import { useColors } from "@/theme";

function icon(name: React.ComponentProps<typeof Feather>["name"]) {
  // Las tabs siempre pasan tabBarActiveTintColor / tabBarInactiveTintColor (strings)
  return function TabIcon({ color }: { color: ColorValue }) {
    return <Feather name={name} size={24} color={String(color)} />;
  };
}

function StreakIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
  return <Ionicons name={focused ? "flame" : "flame-outline"} size={26} color={String(color)} />;
}

export default function TabsLayout() {
  useNotificationOpen();
  useStreak();
  // Anuncios: se pide el consentimiento después del onboarding, no al abrir la app por primera vez
  useEffect(() => {
    initAds();
  }, []);
  const colors = useColors();

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          animation: "fade",
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: colors.muted,
          tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.divider, height: 64, paddingTop: 6 },
          tabBarLabelStyle: { fontFamily: "Inter_500Medium", fontSize: 12 },
        }}
      >
        <Tabs.Screen name="index" options={{ title: "Hoy", tabBarIcon: icon("sun") }} />
        <Tabs.Screen name="explore" options={{ title: "Explorar", tabBarIcon: icon("compass") }} />
        <Tabs.Screen name="streak" options={{ title: "Racha", tabBarIcon: StreakIcon }} />
        <Tabs.Screen name="favorites" options={{ title: "Favoritos", tabBarIcon: icon("heart") }} />
        <Tabs.Screen name="settings" options={{ title: "Ajustes", tabBarIcon: icon("sliders") }} />
      </Tabs>
      <RewardModal />
    </>
  );
}