import { Modal, View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeStyles, useColors } from "@/theme";

export type ShareAction = "image" | "text" | "copy";

type Props = {
  visible: boolean;
  onClose: () => void;
  onSelect: (action: ShareAction) => void;
};

const OPTIONS: { action: ShareAction; label: string; icon: React.ComponentProps<typeof Ionicons>["name"] }[] = [
  { action: "image", label: "Compartir como imagen", icon: "image-outline" },
  { action: "text", label: "Compartir como texto", icon: "chatbubble-ellipses-outline" },
  { action: "copy", label: "Copiar texto", icon: "copy-outline" },
];

export default function ShareSheet({ visible, onClose, onSelect }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Cerrar" accessibilityRole="button" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.handle} />
        <Text style={styles.title} maxFontSizeMultiplier={1.3}>
          Compartir frase
        </Text>
        {OPTIONS.map((o) => (
          <Pressable
            key={o.action}
            accessibilityRole="button"
            onPress={() => onSelect(o.action)}
            style={({ pressed }) => [styles.option, pressed && styles.pressed]}
          >
            <Ionicons name={o.icon} size={22} color={colors.accent} />
            <Text style={styles.label}>{o.label}</Text>
          </Pressable>
        ))}
        <Pressable accessibilityRole="button" onPress={onClose} style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}>
          <Text style={styles.cancelText}>Cancelar</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((colors) => ({
  backdrop: { flex: 1, backgroundColor: colors.backdrop },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 16, paddingTop: 12 },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: 16 },
  title: { fontFamily: "Fraunces_600SemiBold", fontSize: 22, color: colors.text, marginBottom: 8, paddingHorizontal: 8 },
  option: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 8, borderRadius: 16 },
  pressed: { backgroundColor: colors.pressed },
  label: { flex: 1, fontFamily: "Inter_500Medium", fontSize: 16, color: colors.text },
  cancel: { minHeight: 52, marginTop: 8, alignItems: "center", justifyContent: "center", borderRadius: 26, borderWidth: 1, borderColor: colors.border },
  cancelText: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: colors.text },
}));
