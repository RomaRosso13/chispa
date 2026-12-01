import { describe, expect, it } from "@jest/globals";
import { LEVELS, REWARDS, extrasPerDay, levelFor, nextReward, rewardFor, streakReminderContent } from "@/lib/streak";

describe("niveles de la flama", () => {
  it.each([
    [0, "Chispa"],
    [2, "Chispa"],
    [3, "Llamita"],
    [7, "Fogata"],
    [14, "Hoguera"],
    [30, "Llama eterna"],
    [100, "Sol interior"],
    [1000, "Sol interior"],
  ])("racha %i → %s", (streak, name) => {
    expect(levelFor(streak).level.name).toBe(name);
  });

  it("la flama crece con cada nivel", () => {
    LEVELS.slice(1).forEach((l, i) => expect(l.size).toBeGreaterThan(LEVELS[i].size));
  });
});

describe("premios", () => {
  it("están ordenados y sin días repetidos", () => {
    const days = REWARDS.map((r) => r.day);
    expect(days).toEqual([...days].sort((a, b) => a - b));
    expect(new Set(days).size).toBe(days.length);
  });

  it("nextReward y rewardFor", () => {
    expect(nextReward(0)?.day).toBe(3);
    expect(nextReward(3)?.day).toBe(7);
    expect(nextReward(365)).toBeUndefined();
    expect(rewardFor(7)?.title).toBe("Semana encendida");
    expect(rewardFor(8)).toBeUndefined();
  });

  it("las frases extra suben a los 7 y 30 días (según la mejor racha)", () => {
    expect(extrasPerDay(0)).toBe(3);
    expect(extrasPerDay(6)).toBe(3);
    expect(extrasPerDay(7)).toBe(4);
    expect(extrasPerDay(29)).toBe(4);
    expect(extrasPerDay(30)).toBe(5);
    expect(extrasPerDay(500)).toBe(5);
  });
});

describe("recordatorio de racha", () => {
  const D = 20000;

  it("no se envía si ese día ya se abrió la app o la racha ya se rompió", () => {
    expect(streakReminderContent({ lastVisit: D, streak: 5 }, D)).toBeNull();
    expect(streakReminderContent({ lastVisit: D - 2, streak: 5 }, D)).toBeNull();
    expect(streakReminderContent({ lastVisit: null, streak: 0 }, D)).toBeNull();
  });

  it("menciona la racha actual", () => {
    expect(streakReminderContent({ lastVisit: D - 1, streak: 12 }, D)?.body).toContain("12 días");
  });

  it("avisa cuando ese día se gana un premio", () => {
    const c = streakReminderContent({ lastVisit: D - 1, streak: 6 }, D);
    expect(c?.title).toBe("¡Hoy ganas un premio!");
    expect(c?.body).toContain("Semana encendida");
  });

  it("con 1 día invita a empezar la racha", () => {
    expect(streakReminderContent({ lastVisit: D - 1, streak: 1 }, D)?.title).toBe("Tu chispa te espera");
  });
});
