export function CardSkeleton() {
  return (
    <div className="glass-2 specular-glow flex flex-col justify-between overflow-hidden rounded-3xl border border-white/50 dark:border-white/15 bg-card/65 dark:bg-card/45 backdrop-blur-2xl shadow-[0_10px_30px_rgba(0,0,0,0.06)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
      <div className="aspect-[4/3] w-full animate-pulse bg-muted/30" />
      <div className="space-y-2.5 p-4">
        {/* Meta badges shimmer */}
        <div className="flex gap-2">
          <div className="h-4 w-14 animate-pulse rounded-md bg-muted/40" />
          <div className="h-4 w-12 animate-pulse rounded-md bg-muted/30" />
          <div className="h-4 w-16 animate-pulse rounded-md bg-muted/30" />
        </div>
        {/* Title */}
        <div className="h-5 w-3/4 animate-pulse rounded-lg bg-foreground/15" />
        {/* Description lines */}
        <div className="h-3.5 w-full animate-pulse rounded bg-muted/30" />
        <div className="h-3.5 w-2/3 animate-pulse rounded bg-muted/20" />
      </div>
      {/* Price and action bar */}
      <div className="px-4 pb-4 pt-1">
        <div className="flex items-center justify-between border-t border-border/50 pt-3">
          <div className="h-5 w-20 animate-pulse rounded-md bg-accent/20" />
          <div className="h-8 w-20 animate-pulse rounded-full bg-accent/25" />
        </div>
      </div>
    </div>
  );
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div className="h-[40vh] min-h-60 w-full animate-pulse rounded-3xl bg-black/10 dark:bg-white/10 shadow-2xl" />
  );
}
