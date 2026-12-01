import { describe, expect, it } from "@jest/globals";
import { LEGACY_IMAGES, images } from "@/data/images";
import { LEGACY_COUNT, QUOTES } from "@/data/quotes";
import { dayIndex, getDailyByIndex } from "@/lib/daily";
import { OCCASIONS, occasionOn, occasionQuote } from "@/lib/occasions";
import { dailyFor, getPool, type DayState } from "@/lib/pool";

const day = (y: number, m: number, d: number) => dayIndex(new Date(y, m - 1, d));
const ALL = ["disciplina", "animo", "calma", "exito", "gratitud"] as const;
const state = (contentLog: DayState["contentLog"] = []): DayState => ({ categories: [...ALL], categoryLog: [], contentLog });

describe("fechas de las festividades", () => {
  it.each([
    [2027, 1, 1, "anio-nuevo"],
    [2027, 2, 14, "amor-amistad"],
    [2027, 3, 8, "dia-mujer"],
    [2027, 3, 21, "primavera"],
    [2027, 4, 30, "dia-nino"],
    [2027, 5, 10, "dia-madres"],
    [2027, 5, 15, "dia-maestro"],
    [2027, 9, 15, "fiestas-patrias"],
    [2027, 9, 16, "fiestas-patrias"],
    [2026, 11, 2, "dia-muertos"],
    [2026, 12, 24, "navidad"],
    [2026, 12, 25, "navidad"],
    [2026, 12, 31, "fin-de-anio"],
  ])("%i-%i-%i es %s", (y, m, d, id) => {
    expect(occasionOn(day(y, m, d))?.occasion.id).toBe(id);
  });

  it("el Día del Padre es el tercer domingo de junio", () => {
    expect(occasionOn(day(2026, 6, 21))?.occasion.id).toBe("dia-padre");
    expect(occasionOn(day(2027, 6, 20))?.occasion.id).toBe("dia-padre");
    expect(occasionOn(day(2026, 6, 14))).toBeUndefined();
    expect(occasionOn(day(2027, 6, 21))).toBeUndefined();
  });

  it("un día normal no tiene festividad", () => {
    expect(occasionOn(day(2026, 11, 30))).toBeUndefined();
    expect(occasionOn(day(2026, 12, 26))).toBeUndefined();
  });
});

describe("frases de festividades", () => {
  it("con los años se usan las 8 frases de cada festividad", () => {
    for (const o of OCCASIONS) {
      const quotes = new Set<string | undefined>();
      for (let y = 2026; y < 2034; y++) for (let off = 0; off < o.days; off++) quotes.add(occasionQuote(o, y, off)?.id);
      expect(quotes.size).toBe(8);
    }
  });

  it("los dos días de una festividad tienen frases distintas", () => {
    const xmas = OCCASIONS.find((o) => o.id === "navidad")!;
    for (let y = 2026; y < 2040; y++) expect(occasionQuote(xmas, y, 0)).not.toEqual(occasionQuote(xmas, y, 1));
  });

  it("en Navidad la frase del día es navideña", () => {
    const d = dailyFor(day(2026, 12, 25), state());
    expect(d.quote.occasion).toBe("navidad");
    expect(d.occasion?.greeting).toBe("¡Feliz Navidad!");
  });

  it("no hay festivas en días anteriores a que existieran (usuarios de la primera versión)", () => {
    const d = day(2026, 11, 2);
    const log = [
      { from: 0, count: LEGACY_COUNT, specials: false },
      { from: d + 10, count: QUOTES.length, specials: true },
    ];
    const result = dailyFor(d, state(log));
    expect(result.quote.occasion).toBeUndefined();
    // y la frase es exactamente la que daba la primera versión con 440 frases
    const legacy = getDailyByIndex(getPool([...ALL], LEGACY_COUNT), images.slice(0, LEGACY_IMAGES), d);
    expect(result.quote).toBe(legacy.quote);
    // y el mismo fondo, elegido solo entre los 40 originales
    expect(result.imageIndex).toBe(legacy.imageIndex);
    expect(result.imageIndex).toBeLessThan(LEGACY_IMAGES);
  });
});
