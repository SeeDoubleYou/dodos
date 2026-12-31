export const $ = (id) => document.getElementById(id);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 1, b) =>
  b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = (a) => a[(Math.random() * a.length) | 0];
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Repeatable random numbers, so a level always looks the same. */
export const seeded =
  (s = 7) =>
  () =>
    (s = (s * 16807) % 2147483647) / 2147483647;

export const store = {
  get(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem('dodos.' + key)) ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem('dodos.' + key, JSON.stringify(value));
    } catch {
      /* storage unavailable */
    }
  },
};
