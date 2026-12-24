import { useEffect, useMemo, useRef, useState } from "react";
import { LANGUAGE_OPTIONS, type LocaleCode } from "../i18n/languages";
import type { useMenuLanguage } from "../i18n/useMenuLanguage";
import { Dialog } from "./Dialog";
import { Icon } from "./Icons";

interface LanguageDialogProps extends ReturnType<typeof useMenuLanguage> {
  open: boolean;
  onClose: () => void;
}

export function LanguageDialog({ open, onClose, locale, setLocale, t }: LanguageDialogProps) {
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement | null>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (open) setQuery("");
  }, [open]);

  const filteredLanguages = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    if (!needle) return LANGUAGE_OPTIONS;
    return LANGUAGE_OPTIONS.filter((option) =>
      [option.localName, option.englishName, option.code].some((value) =>
        value.toLocaleLowerCase().includes(needle)
      )
    );
  }, [query]);

  const selectLocale = (nextLocale: LocaleCode) => {
    setLocale(nextLocale);
    onClose();
  };

  const focusOption = (index: number) => {
    if (!filteredLanguages.length) return;
    const normalized = ((index % filteredLanguages.length) + filteredLanguages.length) % filteredLanguages.length;
    optionRefs.current[normalized]?.focus();
  };

  const focusInitialOption = () => {
    const selectedIndex = filteredLanguages.findIndex((option) => option.code === locale);
    focusOption(selectedIndex >= 0 ? selectedIndex : 0);
  };

  const handleOptionKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const grid = event.currentTarget.parentElement;
    const columnCount = grid
      ? Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(" ").length)
      : 1;
    const movement: Record<string, number> = {
      ArrowUp: -columnCount,
      ArrowDown: columnCount,
      ArrowLeft: -1,
      ArrowRight: 1,
    };
    if (event.key in movement) {
      event.preventDefault();
      focusOption(index + movement[event.key]);
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      focusOption(0);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      focusOption(filteredLanguages.length - 1);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectLocale(filteredLanguages[index].code);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      ariaLabel={t("Choose your language")}
      maxWidth={640}
      initialFocusRef={searchRef}
    >
      <div className="cds-dialog-header">
        <h3 className="cds-dialog-title">{t("Choose your language")}</h3>
        <button
          type="button"
          className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
          aria-label={t("Close")}
          onClick={onClose}
        >
          <Icon name="x" size={15} />
        </button>
      </div>
      <div className="cds-dialog-body flex flex-col gap-4">
        <input
          ref={searchRef}
          type="search"
          className="cds-input w-full"
          placeholder={t("Search languages")}
          aria-label={t("Search languages")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              focusInitialOption();
            }
          }}
        />
        {!filteredLanguages.length && <p role="status" className="text-ink-muted text-sm">{t("No matches")}</p>}
        <div
          role="radiogroup"
          aria-label={t("Choose your language")}
          className="cds-language-grid"
        >
          {filteredLanguages.map((option, index) => {
            const selected = option.code === locale;
            return (
              <button
                key={option.code}
                ref={(node) => {
                  optionRefs.current[index] = node;
                }}
                type="button"
                role="radio"
                aria-checked={selected}
                className="cds-language-option"
                onClick={() => selectLocale(option.code)}
                onKeyDown={(event) => handleOptionKeyDown(event, index)}
              >
                <span className="cds-language-option__text">
                  <span className="cds-language-option__name">{option.localName}</span>
                  <span className="cds-language-option__english">{option.englishName}</span>
                </span>
                {selected && <Icon name="check" size={15} className="cds-language-option__check" />}
              </button>
            );
          })}
        </div>
      </div>
    </Dialog>
  );
}
