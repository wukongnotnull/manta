import { useSyncExternalStore } from "react";
import english from "./interface-en.json";
import { DEFAULT_LOCALE, LANGUAGE_STORAGE_KEY, normalizeLocale, type LocaleCode } from "./languages";

const readPreference = () => {
  try { return normalizeLocale(localStorage.getItem(LANGUAGE_STORAGE_KEY)); }
  catch { return DEFAULT_LOCALE; }
};
let locale = readPreference();
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
export const getLocale = () => locale;
export const useLocale = () => useSyncExternalStore(subscribe, getLocale);
export function setLocale(next: LocaleCode) {
  locale = next;
  try { localStorage.setItem(LANGUAGE_STORAGE_KEY, next); } catch { /* Keep the in-memory choice. */ }
  listeners.forEach(listener => listener());
}

export function ui(source: keyof typeof english, ...values: (string | number)[]) {
  const message = locale === "en-US" ? english[source] : source;
  return values.length ? message.replace(/\{(\d+)\}/g, (_, i: string) => String(values[Number(i)])) : message;
}
