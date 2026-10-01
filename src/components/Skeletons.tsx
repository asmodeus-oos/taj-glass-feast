export function CardSkeleton() {
  return (
    <div className="glass-card overflow-hidden rounded-2xl shadow-sm">
      <div className="aspect-[4/3] w-full animate-pulse bg-black/5 dark:bg-white/5" />
      <div className="space-y-2.5 p-4">
        {/* Meta badges shimmer */}
        <div className="flex gap-2">
          <div className="h-3 w-12 animate-pulse rounded-full bg-black/5 dark:bg-white/5" />
          <div className="h-3 w-16 animate-pulse rounded-full bg-black/5 dark:bg-white/5" />
        </div>
        {/* Title */}
        <div className="h-4.5 w-3/4 animate-pulse rounded-lg bg-black/10 dark:bg-white/10" />
        {/* Description line */}
        <div className="h-3 w-full animate-pulse rounded bg-black/5 dark:bg-white/5" />
        {/* Price and action bar */}
        <div className="flex items-center justify-between pt-2">
          <div className="h-4 w-16 animate-pulse rounded bg-black/10 dark:bg-white/10" />
          <div className="h-7 w-16 animate-pulse rounded-full bg-accent/20" />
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
