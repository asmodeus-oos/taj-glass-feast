import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { ItemCard } from "@/components/ItemCard";
import { CardGridSkeleton } from "@/components/Skeletons";
import { useStorefront } from "@/components/storefront";
import { useI18n } from "@/i18n";
import { branchQuery, menuQuery } from "@/lib/menu";

export const Route = createFileRoute("/$branchSlug/category/$id")({
  head: () => ({
    meta: [
      { title: "Menu category — Taj Mahal New Damietta" },
      {
        name: "description",
        content: "Browse the dishes in this section of the Taj Mahal New Damietta menu and order online.",
      },
      { property: "og:title", content: "Menu category — Taj Mahal New Damietta" },
      {
        property: "og:description",
        content: "Browse the dishes in this section of the Taj Mahal New Damietta menu and order online.",
      },
    ],
  }),
  component: CategoryPage,
});

function CategoryPage() {
  const { branchSlug, id } = Route.useParams();
  const { t, pick } = useI18n();
  const { openItem } = useStorefront();
  const branch = useQuery(branchQuery(branchSlug));
  const menu = useQuery(menuQuery(branch.data?.id));
  const category = menu.data?.find((c) => c.id === id);

  return (
    <main className="mx-auto max-w-6xl space-y-5 p-4">
      {menu.isLoading ? (
        <>
          <div className="h-7 w-40 animate-pulse rounded bg-muted" />
          <CardGridSkeleton />
        </>
      ) : category ? (
        <>
          <h1>{pick(category, "name")}</h1>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
