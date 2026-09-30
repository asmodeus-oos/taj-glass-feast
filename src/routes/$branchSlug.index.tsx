import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Clock, MapPin, Phone } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { ItemCard } from "@/components/ItemCard";
import { ScrollRail } from "@/components/ScrollRail";
import { CardGridSkeleton, HeroSkeleton } from "@/components/Skeletons";
import { useStorefront } from "@/components/storefront";
import { useI18n } from "@/i18n";
import { useCart, type OrderType } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { isOpenNow, mapsUrl } from "@/lib/hours";
import { bestsellers, branchQuery, menuQuery } from "@/lib/menu";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/$branchSlug/")({
  head: () => ({
    meta: [
      { title: "Taj Mahal New Damietta — Order Grills, Pizza & Fateer" },
      {
        name: "description",
        content:
          "Order from Taj Mahal New Damietta: grills, shawarma, pizza, fateer, juices and desserts. Delivery, pickup or dine-in.",
      },
      { property: "og:title", content: "Taj Mahal New Damietta — Order online" },
      {
        property: "og:description",
        content: "Grills, shawarma, pizza, fateer and fresh juices delivered from Taj Mahal New Damietta.",
      },
    ],
  }),
  component: BranchHome,
});

const ORDER_TYPES: OrderType[] = ["delivery", "pickup", "dinein"];

function BranchHome() {
  const { branchSlug } = Route.useParams();
  const { t, pick, lang } = useI18n();
  const { openItem } = useStorefront();
  const { orderType, setOrderType, lines, count, subtotal, total } = useCart();
  const branch = useQuery(branchQuery(branchSlug));
  const menu = useQuery(menuQuery(branch.data?.id));
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const chipsRef = useRef<HTMLDivElement>(null);

  // Keep the active chip centred in the chip bar as the user scrolls sections.
  useEffect(() => {
    const bar = chipsRef.current;
    if (!bar || !activeCategory) return;
    const chip = bar.querySelector<HTMLElement>(`[data-chip="${activeCategory}"]`);
    if (!chip) return;
    const barRect = bar.getBoundingClientRect();
    const chipRect = chip.getBoundingClientRect();
    const delta = chipRect.left + chipRect.width / 2 - (barRect.left + barRect.width / 2);
    bar.scrollBy({ left: delta, behavior: "smooth" });
  }, [activeCategory]);

  const open = useMemo(
    () => (branch.data ? isOpenNow(branch.data.working_hours) : false),
    [branch.data],
  );
  const top = bestsellers(menu.data);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveCategory(visible[0].target.getAttribute("data-cat"));
      },
      { rootMargin: "-140px 0px -60% 0px", threshold: 0 },
    );
    Object.values(sectionRefs.current).forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, [menu.data]);

  if (branch.isLoading) {
    return (
      <main className="mx-auto max-w-6xl space-y-6 p-4">
        <HeroSkeleton />
        <CardGridSkeleton />
      </main>
    );
  }

  const b = branch.data;

  return (
    <main className="mx-auto max-w-6xl p-4">
      {/* Hero Section with Liquid Glass Specular Overlays */}
      <section className="relative overflow-hidden rounded-3xl border border-white/20 shadow-2xl dark:border-white/10">
        <img
          src={b?.cover_url ?? "/food/cover.jpg"}
          alt={b ? pick(b, "name") : ""}
          width={1600}
          height={900}
          className="h-[40vh] min-h-60 w-full object-cover transition-transform duration-700 ease-out hover:scale-102"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end gap-3.5 p-5 md:p-6">
          <div className="glass-2 flex size-18 items-center justify-center rounded-2xl p-2.5 shadow-lg ring-1 ring-white/30 backdrop-blur-xl">
            <img src={b?.logo_url ?? "/food/logo.png"} alt="" width={64} height={64} className="object-contain drop-shadow" />
          </div>
          <div className="min-w-0 flex-1 text-white">
            <h1 className="text-2xl font-black text-white md:text-3xl lg:text-4xl">{b ? pick(b, "name") : ""}</h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-white/90">
              <MapPin className="size-4 shrink-0 text-accent" />
              <span className="truncate">{b ? pick(b, "address") : ""}</span>
            </p>
          </div>
          <span
            className={cn(
              "glass-2 flex items-center gap-2 rounded-full px-4 py-2 text-xs font-black uppercase tracking-wider shadow-md backdrop-blur-xl",
              open ? "text-success border-success/30" : "text-destructive border-destructive/30",
            )}
          >
            <span className={cn("size-2 rounded-full", open ? "bg-success animate-pulse" : "bg-destructive")} />
            {open ? t("open") : t("closed")}
          </span>
        </div>
      </section>

      {/* Primary Actions with Double-Bezel Island Buttons */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
        <a
          href={`tel:${b?.phone ?? ""}`}
          className="tap group flex flex-1 items-center justify-center gap-2.5 rounded-full bg-accent px-5 py-3 font-bold text-accent-foreground shadow-md transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
        >
          <div className="flex size-7 items-center justify-center rounded-full bg-white/20 transition-transform duration-200 group-hover:scale-110">
            <Phone className="size-3.5" />
          </div>
          <span>{t("call")}</span>
        </a>
        <a
          href={mapsUrl(b?.lat ?? null, b?.lng ?? null)}
          target="_blank"
          rel="noreferrer"
          className="tap group flex flex-1 items-center justify-center gap-2.5 rounded-full glass-1 border border-border px-5 py-3 font-bold text-foreground shadow-sm transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
        >
          <div className="flex size-7 items-center justify-center rounded-full bg-black/5 dark:bg-white/10 transition-transform duration-200 group-hover:scale-110">
            <MapPin className="size-3.5 text-accent" />
          </div>
          <span>{t("directions")}</span>
        </a>
      </div>

      {/* Order Type Segmented Glass Pill Switcher */}
      <div className="mt-5">
        <div className="glass-2 specular-glow flex w-full items-center gap-1 rounded-full p-1.5 shadow-md">
          {ORDER_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setOrderType(type)}
              className={cn(
                "tap flex-1 rounded-full px-3 py-2 text-xs sm:text-sm font-extrabold transition-all duration-300",
                orderType === type
                  ? "bg-accent text-accent-foreground shadow-sm scale-100"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t(type)}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 gap-6 lg:flex lg:items-start">
        <div className="min-w-0 flex-1">
          {/* Bestsellers rail */}
          {top.length > 0 ? (
            <section className="mb-6">
              <h2 className="mb-3">{t("mostOrdered")}</h2>
              <ScrollRail className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-y-hidden px-4 py-1.5 md:mx-0 md:px-0">
                {top.map((item, i) => (
                  <div key={item.id} className="w-56 shrink-0 snap-start">
                    <ItemCard item={item} index={i} onSelect={openItem} reveal={false} />
                  </div>
                ))}
              </ScrollRail>
            </section>
          ) : null}

          {/* Category chips */}
          {menu.data && menu.data.length > 0 ? (
            <div className="sticky top-[72px] z-30 -mx-4 px-4 py-2.5 backdrop-blur-md">
              <div className="glass-2 specular-glow rounded-full p-1.5 shadow-lg">
                <ScrollRail ref={chipsRef} className="flex gap-1.5 md:px-10">
                  {menu.data.map((c) => (
                    <a
                      key={c.id}
                      href={`#cat-${c.id}`}
                      data-chip={c.id}
                      className={cn(
                        "tap flex shrink-0 items-center whitespace-nowrap rounded-full px-4 py-2 text-xs sm:text-sm font-bold transition-all duration-200",
                        activeCategory === c.id
                          ? "bg-accent text-accent-foreground shadow-sm"
                          : "text-muted-foreground hover:bg-black/5 dark:hover:bg-white/10 hover:text-foreground",
                      )}
                    >
                      {pick(c, "name")}
                    </a>
                  ))}
                </ScrollRail>
              </div>
            </div>
          ) : null}

          {/* Sections */}
          {menu.isLoading ? (
            <div className="mt-6">
              <CardGridSkeleton />
            </div>
          ) : (
            <div className="mt-6 space-y-10">
              {menu.data?.map((category) => (
                <section
                  key={category.id}
                  id={`cat-${category.id}`}
                  data-cat={category.id}
                  ref={(el) => {
                    sectionRefs.current[category.id] = el;
                  }}
                  className="scroll-mt-40"
                >
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <h2>{pick(category, "name")}</h2>
                    <Link
                      to="/$branchSlug/category/$id"
                      params={{ branchSlug, id: category.id }}
                      className="text-sm font-semibold text-accent"
                    >
                      {t("menu")}
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {category.items.map((item, i) => (
                      <ItemCard key={item.id} item={item} index={i} onSelect={openItem} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>

        {/* Desktop cart panel */}
        <aside className="sticky top-[88px] hidden w-84 shrink-0 lg:block">
          <div className="glass-2 specular-glow rounded-3xl p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-black tracking-tight">{t("cart")}</h2>
              {count > 0 ? (
                <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-extrabold text-accent">
                  {count} {lang === "ar" ? "أصناف" : "items"}
                </span>
              ) : null}
            </div>
            {count === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm font-medium text-muted-foreground">{t("emptyCartBody")}</p>
              </div>
            ) : (
              <>
                <ul className="mb-4 max-h-72 space-y-2.5 overflow-y-auto pe-1">
                  {lines.map((line) => (
                    <li key={line.lineId} className="flex justify-between gap-2.5 text-sm">
                      <span className="truncate font-medium">
                        <span className="num font-bold text-accent">{line.quantity}×</span> {pick(line, "name")}
                      </span>
                      <span className="num font-bold shrink-0">
                        {formatPrice(line.unitPrice * line.quantity, lang)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="space-y-1.5 border-t border-border/60 pt-3 text-sm">
                  <div className="flex justify-between text-muted-foreground">
                    <span>{t("subtotal")}</span>
                    <span className="num font-semibold">{formatPrice(subtotal, lang)}</span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-foreground">
                    <span>{t("total")}</span>
                    <span className="num text-accent">{formatPrice(total, lang)}</span>
                  </div>
                </div>
                <div className="mt-4">
                  <Link
                    to="/$branchSlug/cart"
                    params={{ branchSlug }}
                    className="tap flex w-full items-center justify-center rounded-full bg-accent py-3 font-extrabold text-accent-foreground shadow-md transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                  >
                    {t("viewCart")}
                  </Link>
                </div>
              </>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
