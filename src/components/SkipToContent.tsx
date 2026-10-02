import { useI18n } from "@/i18n";

/**
 * "Skip to content" link (A11Y-1).
 *
 * Keyboard users otherwise have to tab through the whole header — search,
 * theme, language, cart, account — on every page before reaching the content.
 *
 * Rendered once, in the root shell. It targets `#main-content`, which each
 * layout puts on its `<main>` element. The CSS keeps it off-screen until
 * focused rather than using `display: none`, which would drop it from the tab
 * order and defeat the point.
 */
export function SkipToContent() {
  const { t } = useI18n();

  return (
    <a href="#main-content" className="skip-link">
      {t("skipToContent")}
    </a>
  );
}
