import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { makeStyles, useColors } from "@/theme";

type Props = { title?: string; back?: boolean; children?: React.ReactNode };

export default function Screen({ title, back, children }: Props) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      {(title || back) && (
        <View style={styles.header}>
          {back && (
            <Pressable accessibilityRole="button" accessibilityLabel="Regresar" onPress={() => router.back()} hitSlop={8} style={styles.back}>
              <Ionicons name="chevron-back" size={26} color={colors.text} />
            </Pressable>
          )}
          {title && (
            <Text style={[styles.title, back && { paddingLeft: 0 }]} accessibilityRole="header" maxFontSizeMultiplier={1.3}>
              {title}
            </Text>
          )}
        </View>
      )}
      <View style={styles.body}>{children}</View>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: "row", alignItems: "center" },
  back: { width: 44, height: 44, marginLeft: 8, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: "Fraunces_600SemiBold", fontSize: 30, color: colors.text, paddingHorizontal: 24, paddingVertical: 16 },
  body: { flex: 1, paddingHorizontal: 16 },
}));