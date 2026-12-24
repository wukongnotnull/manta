import { setLocale, useLocale } from "./locale";
import messages from "./language-menu.json";

export function useMenuLanguage() {
  const locale = useLocale();
  const t = (key: keyof typeof messages["en-US"]) => messages[locale][key];
  return { locale, setLocale, t };
}
