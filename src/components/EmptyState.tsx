import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** Shared, consistently styled empty state used across storefront and admin. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "glass-card flex flex-col items-center justify-center rounded-3xl border border-border/70 p-10 text-center",
        className,
      )}
      role="status"
    >
      <div className="flex size-16 items-center justify-center rounded-2xl bg-accent/12 text-accent">
        <Icon className="size-8" />
      </div>
      <h3 className="mt-4 text-base font-black text-foreground">{title}</h3>
      {description ? (
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
