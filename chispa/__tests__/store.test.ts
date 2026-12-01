import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { dayIndex } from "@/lib/daily";
import { LEGACY_COUNT, QUOTES } from "@/data/quotes";
import { LEGACY_IMAGES, images } from "@/data/images";
import { categoriesOn, getPool } from "@/lib/pool";
import { useApp } from "@/store/app";

const initial = useApp.getState();
const D = 20000;

beforeEach(() => {
  useApp.setState(initial, true);
  jest.useRealTimers();
});

const visit = (day: number) => useApp.getState().recordVisit(day);

describe("racha", () => {
  it("cuenta días seguidos y no cuenta dos veces el mismo día", () => {
    expect(visit(D)).toBe(1);
    expect(visit(D)).toBeNull();
    expect(visit(D + 1)).toBe(2);
    expect(visit(D + 2)).toBe(3);
    const s = useApp.getState();
    expect([s.streak, s.bestStreak, s.lastVisit]).toEqual([3, 3, D + 2]);
    expect(s.visits).toEqual([D, D + 1, D + 2]);
  });

  it("se reinicia si falta un día, pero conserva la mejor racha", () => {
    [0, 1, 2, 3].forEach((i) => visit(D + i));
    expect(visit(D + 6)).toBe(1);
    const s = useApp.getState();
    expect(s.streak).toBe(1);
    expect(s.bestStreak).toBe(4);
  });

  it("marca un premio nuevo solo la primera vez que se alcanza", () => {
    [0, 1, 2].forEach((i) => visit(D + i));
    expect(useApp.getState().pendingReward).toBe(3);
    useApp.getState().clearReward();

    // se rompe y vuelve a llegar a 3: ya estaba ganado
    [10, 11, 12].forEach((i) => visit(D + i));
    expect(useApp.getState().pendingReward).toBeNull();
  });

  it("reconstruye los días de la racha para usuarios de versiones anteriores", () => {
    useApp.setState({ lastVisit: D, streak: 3, bestStreak: 3, visits: [] });
    visit(D + 1);
    expect(useApp.getState().visits).toEqual([D - 2, D - 1, D, D + 1]);
  });

  it("guarda como máximo ~400 días de visitas", () => {
    for (let i = 0; i < 450; i++) visit(D + i);
    const { visits } = useApp.getState();
    expect(visits.length).toBeLessThanOrEqual(400);
    expect(visits.at(-1)).toBe(D + 449);
  });
});

describe("frases extra", () => {
  it("se limitan según los premios y se reinician cada día", () => {
    const { unlockExtra } = useApp.getState();
    expect([unlockExtra(D), unlockExtra(D), unlockExtra(D), unlockExtra(D)]).toEqual([1, 2, 3, 3]);
    expect(unlockExtra(D + 1)).toBe(1);

    useApp.setState({ bestStreak: 30 });
    expect([2, 3, 4, 5, 5].map(() => useApp.getState().unlockExtra(D + 1))).toEqual([2, 3, 4, 5, 5]);
  });
});

describe("categorías por día (historial fijo)", () => {
  it("los días anteriores conservan las categorías que tenían", () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 10, 12) });
    const today = dayIndex();
    useApp.getState().setSettings({ categories: ["calma"] });

    const { categoryLog, categories } = useApp.getState();
    expect(categoriesOn(today - 5, categoryLog, categories)).toEqual(initial.categories);
    expect(categoriesOn(today, categoryLog, categories)).toEqual(["calma"]);
    expect(categoriesOn(today + 3, categoryLog, categories)).toEqual(["calma"]);
  });

  it("varios cambios el mismo día dejan solo el último", () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 10, 12) });
    useApp.getState().setSettings({ categories: ["calma"] });
    useApp.getState().setSettings({ categories: ["exito", "gratitud"] });
    jest.setSystemTime(new Date(2026, 10, 12, 9));
    useApp.getState().setSettings({ categories: ["animo"] });

    const { categoryLog, categories } = useApp.getState();
    const day10 = dayIndex(new Date(2026, 10, 10));
    expect(categoryLog).toHaveLength(3);
    expect(categoriesOn(day10, categoryLog, categories)).toEqual(["exito", "gratitud"]);
    expect(categoriesOn(day10 + 1, categoryLog, categories)).toEqual(["exito", "gratitud"]);
    expect(categoriesOn(day10 + 2, categoryLog, categories)).toEqual(["animo"]);
  });

  it("cambiar otros ajustes no toca el registro", () => {
    useApp.getState().setSettings({ hour: 9 });
    expect(useApp.getState().categoryLog).toEqual([]);
  });

  it("getPool filtra por categoría y reutiliza la misma lista", () => {
    const pool = getPool(["calma"]);
    expect(pool.length).toBe(128);
    expect(pool.every((q) => q.category === "calma")).toBe(true);
    expect(getPool(["calma"])).toBe(pool);
    expect(getPool(["exito", "calma"])).toBe(getPool(["calma", "exito"]));
  });
});

describe("versiones del contenido", () => {
  it("una instalación nueva usa todas las frases desde siempre", () => {
    useApp.getState().syncContent();
    expect(useApp.getState().contentLog).toEqual([{ from: 0, count: QUOTES.length, specials: true, images: images.length }]);
  });

  it("quien venía de la primera versión conserva las 440 frases en días pasados", () => {
    jest.useFakeTimers({ now: new Date(2026, 11, 1, 10) });
    useApp.setState({ lastVisit: dayIndex() - 1, streak: 4 });
    useApp.getState().syncContent();
    expect(useApp.getState().contentLog).toEqual([
      { from: 0, count: LEGACY_COUNT, specials: false, images: LEGACY_IMAGES },
      { from: dayIndex(), count: QUOTES.length, specials: true, images: images.length },
    ]);
  });

  it("un registro sin número de fondos (versión de prueba anterior) se actualiza desde hoy", () => {
    jest.useFakeTimers({ now: new Date(2026, 11, 3, 10) });
    useApp.setState({ contentLog: [{ from: 0, count: QUOTES.length, specials: true }] });
    useApp.getState().syncContent();
    expect(useApp.getState().contentLog).toEqual([
      { from: 0, count: QUOTES.length, specials: true },
      { from: dayIndex(), count: QUOTES.length, specials: true, images: images.length },
    ]);
  });

  it("no agrega registros si el contenido no cambió", () => {
    useApp.getState().syncContent();
    useApp.getState().syncContent();
    expect(useApp.getState().contentLog).toHaveLength(1);
  });
});

describe("colección", () => {
  it("guarda cada frase una sola vez y en orden", () => {
    const { collect } = useApp.getState();
    ["q001", "q002", "q001", "s001"].forEach(collect);
    expect(useApp.getState().collection).toEqual(["q001", "q002", "s001"]);
  });
});


describe("premios por anuncio", () => {
  it("cada anuncio suma 1 frase extra al límite del día, máximo 3 al día", () => {
    const s = () => useApp.getState();
    [1, 2, 3].forEach(() => s().unlockExtra(D));
    expect(s().unlockExtra(D)).toBe(3); // sin anuncios, tope de 3

    expect(s().grantAdExtra(D)).toBe(true);
    expect(s().unlockExtra(D)).toBe(4);
    expect([s().grantAdExtra(D), s().grantAdExtra(D), s().grantAdExtra(D)]).toEqual([true, true, false]);
    expect(s().extrasLimit(D)).toBe(6);

    // al día siguiente se reinicia
    expect(s().extrasLimit(D + 1)).toBe(3);
    expect(s().grantAdExtra(D + 1)).toBe(true);
  });

  it("desbloquear frases de la colección es permanente y también tiene tope diario", () => {
    const s = () => useApp.getState();
    expect([s().grantAdUnlocks(D), s().grantAdUnlocks(D), s().grantAdUnlocks(D), s().grantAdUnlocks(D)]).toEqual([true, true, true, false]);
    expect(s().adUnlocks).toBe(9);
    expect(s().grantAdUnlocks(D + 1)).toBe(true);
    expect(s().adUnlocks).toBe(12);
  });
});
