import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, { ZoomIn } from "react-native-reanimated";
import { dateFromIndex } from "@/lib/daily";
import { makeStyles, useColors } from "@/theme";

const WEEKS = 5;
const DAY_LETTERS = ["L", "M", "X", "J", "V", "S", "D"];

type Props = { today: number; visits: number[] };

// Últimas 5 semanas (de lunes a domingo). Cada día visitado se "enciende".
export default function StreakCalendar({ today, visits }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const visited = new Set(visits);
  const weekday = (dateFromIndex(today).getUTCDay() + 6) % 7; // 0 = lunes
  const start = today - weekday - (WEEKS - 1) * 7;
  const cells = Array.from({ length: WEEKS * 7 }, (_, i) => start + i);
  const lit = cells.filter((d) => visited.has(d)).length;

  return (
    <View>
      <Text style={styles.summary}>
        {lit === 1 ? "1 día encendido" : `${lit} días encendidos`} en las últimas {WEEKS} semanas
      </Text>
      <View style={styles.row}>
        {DAY_LETTERS.map((l) => (
          <Text key={l} style={styles.letter} importantForAccessibility="no">
            {l}
          </Text>
        ))}
      </View>
      <View style={styles.grid}>
        {cells.map((d, i) => {
          const isFuture = d > today;
          const on = visited.has(d);
          const isToday = d === today;
          const label = dateFromIndex(d).toLocaleDateString("es-MX", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
          return (
            <View
              key={d}
              style={styles.cellWrap}
              accessible={!isFuture}
              accessibilityLabel={isFuture ? undefined : `${label}: ${on ? "encendido" : "sin visita"}`}
            >
              {on ? (
                <Animated.View entering={ZoomIn.delay(i * 18).springify()} style={[styles.cell, styles.cellOn, isToday && styles.today]}>
                  <Ionicons name="flame" size={16} color={colors.onAccent} />
                </Animated.View>
              ) : (
                <View style={[styles.cell, !isFuture && styles.cellOff, isToday && styles.today]}>
                  {!isFuture && <View style={styles.dot} />}
                </View>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  summary: { fontFamily: "Inter_400Regular", fontSize: 14, color: colors.muted, marginBottom: 12 },
  row: { flexDirection: "row" },
  letter: { flex: 1, textAlign: "center", fontFamily: "Inter_500Medium", fontSize: 12, color: colors.muted, marginBottom: 6 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cellWrap: { width: `${100 / 7}%`, aspectRatio: 1, padding: 3, alignItems: "center", justifyContent: "center" },
  cell: { width: "100%", height: "100%", maxWidth: 40, maxHeight: 40, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  cellOn: { backgroundColor: colors.accent },
  cellOff: { backgroundColor: colors.divider },
  today: { borderWidth: 2, borderColor: colors.text },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.border },
}));
