import { describe, expect, it } from "@jest/globals";
import { LEGACY_IMAGES, images } from "@/data/images";
import { QUOTES, SPECIAL, quoteById } from "@/data/quotes";
import { OCCASIONS } from "@/lib/occasions";
import { REWARDS, collectionBonus, rewardPerks } from "@/lib/streak";

const all = [...QUOTES, ...SPECIAL];
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z ]/g, "")
    .replace(/\s+/g, " ")
    .trim();

describe("contenido de las frases", () => {
  it("ids únicos y consecutivos", () => {
    expect(new Set(all.map((q) => q.id)).size).toBe(all.length);
    QUOTES.forEach((q, i) => expect(q.id).toBe(`q${String(i + 1).padStart(3, "0")}`));
  });

  it("128 frases por categoría", () => {
    for (const c of ["disciplina", "animo", "calma", "exito", "gratitud"]) {
      expect(QUOTES.filter((q) => q.category === c)).toHaveLength(128);
    }
  });

  it("sin textos repetidos", () => {
    expect(new Set(all.map((q) => norm(q.text))).size).toBe(all.length);
  });

  it("puntuación correcta: sin comillas rectas, signos de apertura y cierre parejos", () => {
    for (const q of all) {
      expect(q.text).not.toContain('"');
      expect((q.text.match(/¿/g) ?? []).length).toBe((q.text.match(/\?/g) ?? []).length);
      expect((q.text.match(/¡/g) ?? []).length).toBe((q.text.match(/!/g) ?? []).length);
      expect(q.text).toMatch(/[.!?”]$/);
    }
  });

  it("las festivas pertenecen a una festividad existente y las normales a ninguna", () => {
    const ids = new Set(OCCASIONS.map((o) => o.id));
    SPECIAL.forEach((q) => expect(ids.has(q.occasion!)).toBe(true));
    QUOTES.forEach((q) => expect(q.occasion).toBeUndefined());
    expect(quoteById("s001")?.occasion).toBe("anio-nuevo");
  });
});

describe("colección y premios", () => {
  it("la racha desbloquea más frases en la colección", () => {
    expect(collectionBonus(0)).toBe(5);
    expect(collectionBonus(3)).toBe(10);
    expect(collectionBonus(7)).toBe(15);
    expect(collectionBonus(365)).toBe(5 + REWARDS.reduce((s, r) => s + r.unlocks, 0));
  });

  it("cada premio describe lo que se gana", () => {
    expect(rewardPerks(REWARDS[1])).toEqual(["+1 frase extra cada día", "+5 frases en tu colección"]);
    expect(rewardPerks(REWARDS[0])).toEqual(["+5 frases en tu colección"]);
  });
});

describe("fondos", () => {
  it("hay 120 fondos, de los cuales 40 son de la primera versión", () => {
    expect(images).toHaveLength(120);
    expect(LEGACY_IMAGES).toBe(40);
  });
});
