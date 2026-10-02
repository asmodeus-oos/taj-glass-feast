import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { ItemCard } from "@/components/ItemCard";
import { CardGridSkeleton } from "@/components/Skeletons";
import { useStorefront } from "@/components/storefront";
import { useI18n } from "@/i18n";
import { branchQuery, menuQuery } from "@/lib/menu";

import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/$branchSlug/category/$id")({
  loader: async ({ params }) => {
    try {
      const { data } = await supabase
        .from("categories")
        .select("id, name_en, name_ar, image_url")
        .eq("id", params.id)
        .maybeSingle();
      return { category: data };
    } catch {
      return { category: null };
    }
  },
  head: ({ params, loaderData }) => {
    const isRasElBar = params.branchSlug === "ras-el-bar";
    const branchName = isRasElBar ? "Ras El Bar" : "New Damietta";
    const branchNameAr = isRasElBar ? "رأس البر" : "دمياط الجديدة";

    const catNameEn = loaderData?.category?.name_en || "Menu";
    const catNameAr = loaderData?.category?.name_ar || "قائمة الطعام";
    const catImage = loaderData?.category?.image_url || "/food/cover.jpg";

    const title = `${catNameEn} (${catNameAr}) — Taj Mahal ${branchName} | مطعم تاج محل ${branchNameAr}`;
    const description = `Order ${catNameEn} online from Taj Mahal ${branchName}. Fresh charcoal grills, pizza and savory fateer delivered hot across Damietta.`;
    const canonicalUrl = `https://taj-glass-feast.lovable.app/${params.branchSlug}/category/${params.id}`;

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "restaurant.menu_section" },
        { property: "og:url", content: canonicalUrl },
        { property: "og:image", content: catImage },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: catImage },
      ],
      links: [{ rel: "canonical", href: canonicalUrl }],
    };
  },
  component: CategoryPage,
});

function CategoryPage() {
  const { branchSlug, id } = Route.useParams();
  const { t, pick, lang } = useI18n();
  const { openItem } = useStorefront();
  const branch = useQuery(branchQuery(branchSlug));
  const menu = useQuery(menuQuery(branch.data?.id));
  const category = menu.data?.find((c) => c.id === id);

  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-5 p-4">
      {menu.isLoading ? (
        <>
          <div className="h-7 w-40 animate-pulse rounded bg-muted" />
          <CardGridSkeleton />
        </>
      ) : category ? (
        <>
          <div className="flex flex-col gap-1 border-b border-border/50 pb-4">
            <h1 className="text-2xl sm:text-3xl font-black text-foreground">
              {pick(category, "name")}
            </h1>
            <p className="text-sm text-muted-foreground font-medium">
              {lang === "ar"
                ? `تصفح أشهى أطباق ومأكولات قسم ${pick(category, "name")} في مطعم تاج محل`
                : `Explore fresh dishes from the ${pick(category, "name")} section at Taj Mahal`}
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {category.items.map((item, i) => (
              <ItemCard key={item.id} item={item} index={i} onSelect={openItem} />
            ))}
          </div>
        </>
      ) : (
        <p className="py-16 text-center text-muted-foreground">{t("noResults")}</p>
      )}
    </main>
  );
}
