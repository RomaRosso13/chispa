import { describe, expect, it } from "@jest/globals";
import { dateFromIndex, dayIndex, getDailyByIndex, getExtraByIndex, imageIndexFor, shuffled } from "@/lib/daily";

const quotes = Array.from({ length: 88 }, (_, i) => `q${i}`);
const images = Array.from({ length: 40 }, (_, i) => i);

describe("dayIndex", () => {
  it("usa el día local, no UTC", () => {
    // 23:30 del 1 de marzo local sigue siendo 1 de marzo
    expect(dayIndex(new Date(2026, 2, 1, 23, 30))).toBe(dayIndex(new Date(2026, 2, 1, 0, 5)));
    expect(dayIndex(new Date(2026, 2, 2, 0, 0))).toBe(dayIndex(new Date(2026, 2, 1)) + 1);
  });

  it("dateFromIndex devuelve el mismo día (en UTC)", () => {
    const d = dayIndex(new Date(2026, 10, 30));
    const date = dateFromIndex(d);
    expect([date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()]).toEqual([2026, 10, 30]);
  });
});

describe("frase del día", () => {
  it("es la misma para el mismo día", () => {
    expect(getDailyByIndex(quotes, images, 20500)).toEqual(getDailyByIndex(quotes, images, 20500));
  });

  it("no repite frase en todo un ciclo del pool", () => {
    const seen = new Set(Array.from({ length: quotes.length }, (_, i) => getDailyByIndex(quotes, images, 20000 + i).quote));
    expect(seen.size).toBe(quotes.length);
  });

  it("imageIndex apunta a la imagen devuelta", () => {
    const { image, imageIndex } = getDailyByIndex(quotes, images, 20123);
    expect(images[imageIndex]).toBe(image);
  });
});

describe("frases extra", () => {
  it.each([1, 2, 3, 4, 88, 440])("nunca repiten la del día ni entre sí (pool de %i)", (n) => {
    const pool = Array.from({ length: n }, (_, i) => i);
    for (let d = 20000; d < 20100; d++) {
      const picks = [getDailyByIndex(pool, images, d).quote, ...[1, 2, 3, 4].map((k) => getExtraByIndex(pool, images, d, k).quote)];
      expect(new Set(picks).size).toBe(Math.min(5, n));
    }
  });

  it("son estables para el mismo día", () => {
    expect(getExtraByIndex(quotes, images, 20500, 2)).toEqual(getExtraByIndex(quotes, images, 20500, 2));
  });
});

describe("Explorar", () => {
  it("imageIndexFor es estable y está en rango", () => {
    expect(imageIndexFor("q123", 40)).toBe(imageIndexFor("q123", 40));
    for (let i = 0; i < 500; i++) {
      const idx = imageIndexFor(`q${i}`, 40);
      expect(idx).toBeGreaterThanOrEqual(0);
      expect(idx).toBeLessThan(40);
    }
  });

  it("shuffled conserva todos los elementos", () => {
    expect([...shuffled(quotes, 4242)].sort()).toEqual([...quotes].sort());
  });
});
