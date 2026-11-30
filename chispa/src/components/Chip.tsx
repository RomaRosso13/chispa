import { Pressable, Text } from "react-native";
import { haptic } from "@/lib/haptics";
import { makeStyles } from "@/theme";

type Props = { label: string; selected: boolean; onPress: () => void; round?: boolean; accessibilityLabel?: string };

export default function Chip({ label, selected, onPress, round, accessibilityLabel }: Props) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      onPress={() => {
        haptic.select();
        onPress();
      }}
      style={[styles.chip, round && styles.round, selected && styles.selected]}
    >
      <Text style={[styles.text, selected && styles.textSelected]} maxFontSizeMultiplier={round ? 1.2 : 1.5}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  chip: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  round: { minWidth: 44, paddingHorizontal: 0 },
  selected: { backgroundColor: colors.accent, borderColor: colors.accent },
  text: { fontFamily: "Inter_500Medium", fontSize: 15, color: colors.text },
  textSelected: { fontFamily: "Inter_600SemiBold", color: colors.onAccent },
}));