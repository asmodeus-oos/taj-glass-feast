import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Check, ChevronDown, MapPin } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useI18n } from "@/i18n";
import { isOpenNow } from "@/lib/hours";
import { branchesQuery } from "@/lib/menu";
import { cn } from "@/lib/utils";

/** Branch selector: shows the active branch and lets customers switch when >1 exists. */
export function BranchSwitcher({ currentSlug }: { currentSlug: string }) {
  const { lang, pick } = useI18n();
  const branches = useQuery(branchesQuery());
  const list = branches.data ?? [];
  const current = list.find((b) => b.slug === currentSlug) ?? list[0];

  if (!current || list.length === 0) return null;

  const open = isOpenNow(current.working_hours);

  // Single-branch restaurants: show a non-interactive status chip.
  if (list.length <= 1) {
    return (
      <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/60 px-3.5 py-2 text-xs font-bold text-foreground backdrop-blur-md">
        <MapPin className="size-3.5 text-accent" />
        <span className="truncate">{pick(current, "name")}</span>
        <span
          className={cn("size-1.5 shrink-0 rounded-full", open ? "bg-success" : "bg-destructive")}
        />
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="tap mb-4 inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/60 px-3.5 py-2 text-xs font-bold text-foreground shadow-sm backdrop-blur-md transition-colors hover:border-accent/40"
        >
          <MapPin className="size-3.5 text-accent" />
          <span className="truncate">{pick(current, "name")}</span>
          <span
            className={cn("size-1.5 shrink-0 rounded-full", open ? "bg-success" : "bg-destructive")}
          />
          <ChevronDown className="size-3.5 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={8}
        collisionPadding={12}
        className="glass-3 w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-border/60 bg-background/95 p-2 shadow-2xl backdrop-blur-2xl"
      >
        {list.map((b) => {
          const isCurrent = b.slug === currentSlug;
          const bOpen = isOpenNow(b.working_hours);
          return (
            <DropdownMenuItem key={b.id} asChild>
              <Link
                to="/$branchSlug"
                params={{ branchSlug: b.slug }}
                className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-xs outline-none transition-colors hover:bg-accent/12 focus:bg-accent/12"
              >
                <MapPin className="mt-0.5 size-3.5 shrink-0 text-accent" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-foreground">{pick(b, "name")}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{pick(b, "address")}</p>
                  <span
                    className={cn(
                      "mt-0.5 inline-block text-[10px] font-black",
                      bOpen ? "text-success" : "text-destructive",
                    )}
                  >
                    {bOpen ? (lang === "ar" ? "مفتوح" : "Open") : lang === "ar" ? "مغلق" : "Closed"}
                  </span>
                </div>
                {isCurrent ? <Check className="mt-0.5 size-3.5 shrink-0 text-accent" /> : null}
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
