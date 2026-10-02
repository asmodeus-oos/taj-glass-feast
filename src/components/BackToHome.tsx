import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";

type Variant = "pill" | "icon" | "sidebar";

/**
 * "Back to home" affordance for every page that is not itself the home page.
 *
 * The storefront already gets a back arrow from the shared `Header`, so this is
 * for the surfaces that render their own chrome and previously had no way out:
 * the staff portal, the admin portal and the staff sign-in screen.
 *
 * The arrow mirrors for RTL automatically (`ArrowRight` reads as "back" when
 * the document direction is right-to-left) rather than relying on a transform,
 * so it stays correct next to the logical-property spacing utilities.
 */
export function BackToHome({
  variant = "pill",
  className,
  label,
  onClick,
}: {
  variant?: Variant;
  className?: string;
  /** Overrides the default bilingual label. */
  label?: string;
  /** e.g. to close a mobile drawer after navigating. */
  onClick?: () => void;
}) {
  const { t, dir } = useI18n();
  const Icon = dir === "rtl" ? ArrowRight : ArrowLeft;
  const text = label ?? t("backToHome");

  if (variant === "icon") {
    return (
      <Link
        to="/$branchSlug"
        params={{ branchSlug: "new-damietta" }}
        onClick={onClick}
        aria-label={text}
        title={text}
        className={cn(
          "tap flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-background/60 text-foreground hover:border-accent/40 hover:bg-background transition-all active:scale-90",
          className,
        )}
      >
        <Icon className="size-4" />
      </Link>
    );
  }

  if (variant === "sidebar") {
    return (
      <Link
        to="/$branchSlug"
        params={{ branchSlug: "new-damietta" }}
        onClick={onClick}
        className={cn(
          "tap flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-muted-foreground transition-colors hover:bg-background/80 hover:text-foreground",
          className,
        )}
      >
        <Icon className="size-4" />
        <span>{text}</span>
      </Link>
    );
  }

  return (
    <Link
      to="/$branchSlug"
      params={{ branchSlug: "new-damietta" }}
      onClick={onClick}
      className={cn(
        "tap inline-flex items-center gap-2 rounded-2xl glass-2 border border-border/70 px-3.5 py-1.5 text-xs font-bold text-muted-foreground shadow-xs transition-all hover:border-accent/40 hover:text-foreground",
        className,
      )}
    >
      <Icon className="size-3.5" />
      <span>{text}</span>
    </Link>
  );
}
