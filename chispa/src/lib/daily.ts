// PRNG simple y determinista (mulberry32)
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Permutación fija por semilla (Fisher-Yates). Se guarda en caché: se pide muchas veces con los mismos datos.
const shuffleCache = new Map<string, number[]>();

function seededShuffle(n: number, seed: number): number[] {
  const key = `${n}:${seed}`;
  const cached = shuffleCache.get(key);
  if (cached) return cached;
  const arr = Array.from({ length: n }, (_, i) => i);
  const rand = rng(seed);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  shuffleCache.set(key, arr);
  return arr;
}

const SEED_Q = 1234;
const SEED_I = 5678;
const SEED_EXTRA = 9100;

// Día local (no UTC), para que cambie a medianoche del usuario
export function dayIndex(date = new Date()): number {
  const local = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.floor(local / 86_400_000);
}

export function getDailyByIndex<Q, I>(quotes: readonly Q[], images: readonly I[], d: number) {
  const q = seededShuffle(quotes.length, SEED_Q)[d % quotes.length];
  const imageIndex = seededShuffle(images.length, SEED_I)[d % images.length];
  return { quote: quotes[q], image: images[imageIndex], imageIndex };
}

// Frase extra número k (1, 2, 3...) del día d. Nunca repite la del día ni las extras anteriores.
export function getExtraByIndex<Q, I>(quotes: readonly Q[], images: readonly I[], d: number, k: number) {
  const n = quotes.length;
  const taken = new Set<number>();
  let pick = 0;
  // j = 0 es la frase del día; cada extra toma la primera de su orden que no se haya usado
  for (let j = 0; j <= k; j++) {
    const order = seededShuffle(n, j === 0 ? SEED_Q : SEED_EXTRA + j);
    let pos = d % n;
    while (taken.has(order[pos]) && taken.size < n) pos = (pos + 1) % n;
    pick = order[pos];
    taken.add(pick);
  }
  const imageIndex = seededShuffle(images.length, SEED_I + k)[d % images.length];
  return { quote: quotes[pick], image: images[imageIndex], imageIndex };
}

// Imagen fija para una frase (para Explorar): siempre la misma para la misma frase
export function imageIndexFor(id: string, count: number) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (Math.imul(h, 31) + id.charCodeAt(i)) | 0;
  return Math.abs(h) % count;
}

// Orden fijo "barajado" de una lista (para Explorar)
export function shuffled<T>(items: readonly T[], seed: number): T[] {
  return seededShuffle(items.length, seed).map((i) => items[i]);
}

export function getDaily<Q, I>(quotes: readonly Q[], images: readonly I[], date = new Date()) {
  return getDailyByIndex(quotes, images, dayIndex(date));
}

export function dateFromIndex(d: number) {
  return new Date(d * 86_400_000); // medianoche UTC; formatear con timeZone: "UTC"
}