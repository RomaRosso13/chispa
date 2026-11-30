import { Text } from "react-native";
import Animated, { FadeInDown, FadeOutDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useToast } from "@/lib/toast";
import { makeStyles } from "@/theme";

const TAB_BAR = 64;

export default function Toast() {
  const styles = useStyles();
  const { message, id } = useToast();
  const insets = useSafeAreaInsets();
  if (!message) return null;

  return (
    <Animated.View
      key={id}
      entering={FadeInDown.duration(200)}
      exiting={FadeOutDown.duration(200)}
      pointerEvents="none"
      style={[styles.toast, { bottom: insets.bottom + TAB_BAR + 16 }]}
    >
      <Text style={styles.text} maxFontSizeMultiplier={1.4}>
        {message}
      </Text>
    </Animated.View>
  );
}

const useStyles = makeStyles((colors) => ({
  toast: {
    position: "absolute",
    alignSelf: "center",
    maxWidth: "90%",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: colors.text,
  },
  text: { fontFamily: "Inter_500Medium", fontSize: 15, color: colors.bg, textAlign: "center" },
}));
