// Same rules as web/js/store.js, so client and server agree on what "the same title" means.
export const tidy = (s: unknown): string => String(s ?? '').replace(/\s+/g, ' ').trim();

// Case- and accent-insensitive key: "carli" matches "Çarli", "lisi" matches "Lisi".
export const titleKey = (s: string): string =>
  tidy(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const pad = (n: number) => String(n).padStart(2, '0');
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => isoDate(new Date());
export const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return isoDate(d);
};
