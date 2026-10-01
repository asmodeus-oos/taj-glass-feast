import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Flame, Leaf, MapPin, Phone, Search, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { ItemCard } from "@/components/ItemCard";
import { BranchSwitcher } from "@/components/BranchSwitcher";
import { OffersStrip } from "@/components/OffersStrip";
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
  loader: async ({ context: { queryClient }, params }) => {
    try {
      const branch = await queryClient.ensureQueryData(branchQuery(params.branchSlug));
      let menu;
      if (branch?.id) {
        menu = await queryClient.ensureQueryData(menuQuery(branch.id));
      }
      return { branch, menu };
    } catch {
      return { branch: null, menu: null };
    }
  },
  head: ({ params, loaderData }) => {
    const isRasElBar = params.branchSlug === "ras-el-bar";
    const branchName = isRasElBar ? "Ras El Bar" : "New Damietta";
    const branchNameAr = isRasElBar ? "رأس البر" : "دمياط الجديدة";
    const branch = loaderData?.branch as any;
    const menu = loaderData?.menu as any;

    const title = `Taj Mahal ${branchName} — Grills, Shawarma & Pizza | مطعم تاج محل ${branchNameAr}`;
    const description = `Order online from Taj Mahal ${branchName}. Charcoal grills, tender shawarma, handcrafted Italian pizza, and savory fateer delivered fast in Damietta.`;

    // Aggregate rating only from items that have a real rating.
    const ratedItems = (menu ?? [])
      .flatMap((c: any) => c.items ?? [])
      .filter((i: any) => typeof i.rating === "number" && i.rating > 0)
      .slice(0, 20);
    const aggregate =
      ratedItems.length > 0
        ? {
            "@type": "AggregateRating",
            ratingValue:
              Math.round(
                (ratedItems.reduce((s: number, i: any) => s + i.rating, 0) / ratedItems.length) *
                  10,
              ) / 10,
            reviewCount: ratedItems.reduce((s: number, i: any) => s + (i.review_count || 0), 0),
          }
        : undefined;

    const restaurant = {
      "@context": "https://schema.org",
      "@type": "Restaurant",
      "@id": `https://taj-glass-feast.lovable.app/${params.branchSlug}#restaurant`,
      name: branch ? `${branch.name_en} / ${branch.name_ar}` : `Taj Mahal — ${branchName}`,
      alternateName: `تاج محل — ${branchNameAr}`,
      url: `https://taj-glass-feast.lovable.app/${params.branchSlug}`,
      image: [branch?.cover_url || "/food/cover.jpg", branch?.logo_url || "/food/logo.png"].filter(
        Boolean,
      ),
      logo: branch?.logo_url || "/food/logo.png",
      servesCuisine: ["Egyptian", "Grills", "Shawarma", "Pizza", "Fateer"],
      priceRange: "EGP 25–270",
      hasMenu: `https://taj-glass-feast.lovable.app/${params.branchSlug}`,
      acceptsReservations: false,
      telephone: branch?.phone || "+201000000000",
      address: {
        "@type": "PostalAddress",
        streetAddress: branch?.address_en || "Central Area, New Damietta",
        addressLocality: branchName,
        addressRegion: "Damietta Governorate",
        addressCountry: "EG",
      },
      ...(aggregate ? { aggregateRating: aggregate } : {}),
      potentialAction: {
        "@type": "OrderAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `https://taj-glass-feast.lovable.app/${params.branchSlug}`,
          inLanguage: ["ar", "en"],
        },
        deliveryMethod: ["http://purl.org/goodrelations/v1#DeliveryModeOwnFleet"],
      },
    };

    const menuSchema = {
      "@context": "https://schema.org",
      "@type": "Menu",
      name: branch ? `${branch.name_en} Menu` : "Taj Mahal Menu",
      hasMenuSection: (menu ?? []).map((c: any) => ({
        "@type": "MenuSection",
        name: c.name_en,
        hasMenuItem: (c.items ?? []).slice(0, 10).map((i: any) => ({
          "@type": "MenuItem",
          name: i.name_en,
          description: i.description_en || undefined,
          offers: {
            "@type": "Offer",
            price: (i.base_price / 100).toFixed(2),
            priceCurrency: "EGP",
          },
        })),
      })),
    };

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "restaurant" },
        { property: "og:url", content: `https://taj-glass-feast.lovable.app/${params.branchSlug}` },
        { property: "og:image", content: branch?.cover_url || "/food/cover.jpg" },
        { property: "og:locale", content: "ar_EG" },
        { property: "og:locale:alternate", content: "en_US" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:image", content: branch?.cover_url || "/food/cover.jpg" },
      ],
      links: [
        { rel: "canonical", href: `https://taj-glass-feast.lovable.app/${params.branchSlug}` },
      ],
      links: [
        { rel: "canonical", href: `https://taj-glass-feast.lovable.app/${params.branchSlug}` },
      ],
      scripts: [
        { type: "application/ld+json", id: "ld-restaurant", children: JSON.stringify(restaurant) },
        { type: "application/ld+json", id: "ld-menu", children: JSON.stringify(menuSchema) },
        {
          type: "application/ld+json",
          id: "ld-breadcrumbs",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: "https://taj-glass-feast.lovable.app/",
              },
              {
                "@type": "ListItem",
                position: 2,
                name: branch ? branch.name_en : branchName,
                item: `https://taj-glass-feast.lovable.app/${params.branchSlug}`,
              },
            ],
          }),
        },
      ],
    };
  },
  component: BranchHome,
});

const ORDER_TYPES: OrderType[] = ["delivery", "pickup", "dinein"];

type DietaryFilter = "all" | "bestseller" | "spicy" | "vegetarian" | "budget";

function BranchHome() {
  const { branchSlug } = Route.useParams();
  const { t, pick, lang } = useI18n();
  const { openItem } = useStorefront();
  const { orderType, setOrderType, lines, count, subtotal, total } = useCart();
  const branch = useQuery(branchQuery(branchSlug));
  const menu = useQuery(menuQuery(branch.data?.id));
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<DietaryFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const chipsRef = useRef<HTMLDivElement>(null);

  // 300ms Search Debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim().toLowerCase());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Filtered menu categories & items
  const filteredMenu = useMemo(() => {
    if (!menu.data) return [];
    return menu.data
      .map((cat) => {
        const items = cat.items.filter((item) => {
          // Debounced search query match
          if (debouncedQuery) {
            const nameMatch =
              item.name_ar.toLowerCase().includes(debouncedQuery) ||
              item.name_en.toLowerCase().includes(debouncedQuery);
            const descMatch =
              (item.description_ar ?? "").toLowerCase().includes(debouncedQuery) ||
              (item.description_en ?? "").toLowerCase().includes(debouncedQuery);
            if (!nameMatch && !descMatch) return false;
          }
          // Dietary / Tag filter
          if (selectedFilter === "bestseller") return item.tags?.includes("bestseller");
          if (selectedFilter === "spicy") return item.tags?.includes("spicy");
          if (selectedFilter === "vegetarian") return item.tags?.includes("vegetarian");
          if (selectedFilter === "budget") return item.base_price <= 15000;
          return true;
        });
        return { ...cat, items };
      })
      .filter((cat) => cat.items.length > 0);
  }, [menu.data, debouncedQuery, selectedFilter]);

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
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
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
    <main className="mx-auto max-w-6xl p-4 pb-32">
      {/* Schema.org Restaurant Structured Data for Google Rich Results */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Restaurant",
            "@id": `https://taj-glass-feast.lovable.app/${branchSlug}#restaurant`,
            name: b ? `${b.name_en} / ${b.name_ar}` : "Taj Mahal Restaurant",
            description:
              lang === "ar"
                ? "مطعم تاج محل — أشهى المشويات على الفحم، الشاورما، الفطائر والبيتزا الإيطالية الطازجة في دمياط الجديدة"
                : "Taj Mahal Restaurant — Authentic charcoal grills, shawarma, handcrafted pizza, and fresh fateer in New Damietta.",
            image: [b?.cover_url || "/food/cover.jpg", b?.logo_url || "/food/logo.png"].filter(
              Boolean,
            ),
            url: `https://taj-glass-feast.lovable.app/${branchSlug}`,
            telephone: b?.phone || "+201000000000",
            priceRange: "$$",
            servesCuisine: [
              "Egyptian",
              "Middle Eastern",
              "Charcoal Grills",
              "Shawarma",
              "Pizza",
              "Fateer",
              "Halal",
            ],
            address: {
              "@type": "PostalAddress",
              streetAddress: b?.address_en || "Central Area, New Damietta",
              addressLocality: "New Damietta",
              addressRegion: "Damietta Governorate",
              addressCountry: "EG",
            },
            geo: {
              "@type": "GeoCoordinates",
              latitude: b?.lat || 31.4395,
              longitude: b?.lng || 31.6744,
            },
            openingHoursSpecification: [
              {
                "@type": "OpeningHoursSpecification",
                dayOfWeek: [
                  "Monday",
                  "Tuesday",
                  "Wednesday",
                  "Thursday",
                  "Friday",
                  "Saturday",
                  "Sunday",
                ],
                opens: "11:00",
                closes: "02:00",
              },
            ],
            menu: `https://taj-glass-feast.lovable.app/${branchSlug}`,
            acceptsReservations: "True",
            potentialAction: {
              "@type": "OrderAction",
              target: {
                "@type": "EntryPoint",
                urlTemplate: `https://taj-glass-feast.lovable.app/${branchSlug}`,
                inLanguage: ["ar", "en"],
                actionPlatform: [
                  "http://schema.org/DesktopWebPlatform",
                  "http://schema.org/MobileWebPlatform",
                ],
              },
              deliveryMethod: ["http://purl.org/goodrelations/v1#DeliveryModeOwnFleet"],
            },
          }),
        }}
      />

      {/* Hero Section with Liquid Glass Specular Overlays */}
      <section className="relative overflow-hidden rounded-3xl border border-white/20 shadow-2xl dark:border-white/10">
        <img
          src={b?.cover_url ?? "/food/cover.jpg"}
          alt={
            b ? `${pick(b, "name")} - Restaurant Front & Ambience` : "Taj Mahal Restaurant Front"
          }
          width={1600}
          height={900}
          // The hero cover is the LCP element on every storefront page.
          fetchPriority="high"
          decoding="async"
          className="h-[40vh] min-h-60 w-full object-cover transition-transform duration-700 ease-out hover:scale-102"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end gap-3.5 p-5 md:p-6">
          <div className="glass-2 flex size-18 items-center justify-center rounded-2xl p-2.5 shadow-lg ring-1 ring-white/30 backdrop-blur-xl">
            <img
              src={b?.logo_url ?? "/food/logo.png"}
              alt={b ? `${pick(b, "name")} Logo` : "Taj Mahal Logo"}
              width={64}
              height={64}
              className="object-contain drop-shadow"
            />
          </div>
          <div className="min-w-0 flex-1 text-white">
            <h1 className="text-2xl font-black text-white md:text-3xl lg:text-4xl">
              <span className="block">{b ? pick(b, "name") : "Taj Mahal"}</span>
              <span className="mt-1 block text-sm font-semibold tracking-normal text-white/90 md:text-base">
                {lang === "ar"
                  ? "أشهى المشويات، الشاورما، الفطائر والبيتزا الإيطالية الطازجة"
                  : "Authentic Charcoal Grills, Shawarma, Handcrafted Pizza & Fresh Fateer"}
              </span>
            </h1>
            <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-white/90">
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
            <span
              className={cn(
                "size-2 rounded-full",
                open ? "bg-success animate-pulse" : "bg-destructive",
              )}
            />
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
          {/* Branch selector / status */}
          <BranchSwitcher currentSlug={branchSlug} />

          {/* Active offers */}
          <OffersStrip />

          {/* Bestsellers rail */}
          {top.length > 0 ? (
            <section className="mb-6">
              <h2 className="mb-3">{t("mostOrdered")}</h2>
              <ScrollRail className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-y-hidden px-4 py-1.5 md:mx-0 md:px-0">
                {top.map((item, i) => (
                  <div key={item.id} className="w-[min(64vw,15rem)] shrink-0 snap-start sm:w-56">
                    <ItemCard item={item} index={i} onSelect={openItem} reveal={false} />
                  </div>
                ))}
              </ScrollRail>
            </section>
          ) : null}

          {/* Search & Dietary Filters Container */}
          <div className="top-header sticky z-30 -mx-4 space-y-2.5 px-4 pb-2.5 pt-3 backdrop-blur-md">
            {/* Embedded Search Pill */}
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute size-4 text-muted-foreground ltr:left-4 rtl:right-4" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("searchPlaceholder")}
                aria-label={t("search")}
                className="w-full rounded-full border border-border/80 bg-card/75 py-2.5 text-xs sm:text-sm outline-none backdrop-blur-md transition-all focus:border-accent focus:bg-card focus:ring-2 focus:ring-accent/20 ltr:pl-10 ltr:pr-9 rtl:pr-10 rtl:pl-9"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label={t("clear")}
                  className="tap absolute flex size-7 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 ltr:right-3 rtl:left-3"
                >
                  <X className="size-3.5 text-muted-foreground" />
                </button>
              ) : null}
            </div>

            {/* Category Chips Bar */}
            {menu.data && menu.data.length > 0 ? (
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
            ) : null}

            {/* Dietary & Price Filter Pills */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar py-1">
              <button
                type="button"
                onClick={() => setSelectedFilter("all")}
                className={cn(
                  "tap flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all duration-200",
                  selectedFilter === "all"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "glass-1 text-muted-foreground hover:text-foreground",
                )}
              >
                {t("filterAll")}
              </button>
              <button
                type="button"
                onClick={() => setSelectedFilter("bestseller")}
                className={cn(
                  "tap flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all duration-200",
                  selectedFilter === "bestseller"
                    ? "bg-accent text-accent-foreground shadow-sm"
                    : "glass-1 text-muted-foreground hover:text-foreground",
                )}
              >
                <Flame className="size-3 text-accent" />
                <span>{t("filterBestseller")}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedFilter("spicy")}
                className={cn(
                  "tap flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all duration-200",
                  selectedFilter === "spicy"
                    ? "bg-destructive text-accent-fg shadow-sm"
                    : "glass-1 text-muted-foreground hover:text-foreground",
                )}
              >
                <Flame className="size-3 text-destructive" />
                <span>{t("filterSpicy")}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedFilter("vegetarian")}
                className={cn(
                  "tap flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all duration-200",
                  selectedFilter === "vegetarian"
                    ? "bg-success text-accent-fg shadow-sm"
                    : "glass-1 text-muted-foreground hover:text-foreground",
                )}
              >
                <Leaf className="size-3 text-success" />
                <span>{t("filterVegetarian")}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedFilter("budget")}
                className={cn(
                  "tap flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all duration-200",
                  selectedFilter === "budget"
                    ? "bg-accent-secondary text-black shadow-sm"
                    : "glass-1 text-muted-foreground hover:text-foreground",
                )}
              >
                <Sparkles className="size-3 text-accent-secondary" />
                <span>{lang === "ar" ? "أقل من ١٥٠ ج.م" : "Under 150 EGP"}</span>
              </button>
            </div>
          </div>

          {/* Menu Sections with Active Filters */}
          {menu.isLoading ? (
            <div className="mt-6">
              <CardGridSkeleton />
            </div>
          ) : filteredMenu.length === 0 ? (
            <div className="glass-card mt-8 rounded-3xl p-10 text-center shadow-md">
              <p className="text-base font-bold text-foreground">{t("noResults")}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {lang === "ar"
                  ? "جرب البحث بكلمات أخرى أو مسح التصنيفات"
                  : "Try searching other terms or clearing filters"}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedFilter("all");
                }}
                className="tap mt-4 inline-flex items-center rounded-full bg-accent px-6 py-2 text-xs font-bold text-accent-foreground shadow-sm transition-transform active:scale-95"
              >
                {t("clear")}
              </button>
            </div>
          ) : (
            <div className="mt-6 space-y-12">
              {filteredMenu.map((category) => (
                <section
                  key={category.id}
                  id={`cat-${category.id}`}
                  data-cat={category.id}
                  ref={(el) => {
                    sectionRefs.current[category.id] = el;
                  }}
                  className="scroll-mt-60"
                >
                  <div className="mb-4 flex items-center justify-between border-b border-border/50 pb-2">
                    <h2 className="text-xl font-extrabold tracking-tight">
                      {pick(category, "name")}
                    </h2>
                    <span className="text-xs font-semibold text-muted-foreground">
                      {category.items?.length ?? 0} {lang === "ar" ? "أطباق" : "items"}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
        <aside className="sticky top-header hidden w-80 shrink-0 xl:w-84 lg:block">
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
                        <span className="num font-bold text-accent">{line.quantity}×</span>{" "}
                        {pick(line, "name")}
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
