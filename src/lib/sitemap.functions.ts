export type SitemapEntry = {
  loc: string;
  changefreq: "daily" | "weekly" | "monthly";
  priority: number;
};

export type SitemapData = {
  branches: { slug: string }[];
  categories: { id: string; branchSlug: string }[];
};

/**
 * Public data needed to build the sitemap (active branches + their categories).
 *
 * Deliberately a plain server-only module (not a `createServerFn`): it is called
 * from request middleware during SSR, where invoking a server function would
 * re-enter the request/function middleware chain.
 */
export async function getSitemapData(): Promise<SitemapData> {
  // Public, anon-readable data only. Deliberately avoids the service-role client:
  // the sitemap needs no privileged access, and this keeps it working outside
  // Lovable Cloud (where SUPABASE_SERVICE_ROLE_KEY is not injected).
  const { supabase } = await import("@/integrations/supabase/client");

  const branchesRes = await supabase
    .from("branches")
    .select("id, slug")
    .eq("is_active", true)
    .order("name_en");

  if (branchesRes.error) throw branchesRes.error;

  const branchRows = (branchesRes.data ?? []) as { id: string; slug: string }[];

  if (branchRows.length === 0) return { branches: [], categories: [] };

  const categoriesRes = await supabase
    .from("categories")
    .select("id, branch_id")
    .in(
      "branch_id",
      branchRows.map((b) => b.id),
    )
    .order("sort_order");

  if (categoriesRes.error) throw categoriesRes.error;

  const slugByBranchId = new Map(branchRows.map((b) => [b.id, b.slug]));

  const categories = ((categoriesRes.data ?? []) as { id: string; branch_id: string }[])
    .map((c) => ({ id: c.id, branchSlug: slugByBranchId.get(c.branch_id) }))
    .filter((c): c is { id: string; branchSlug: string } => Boolean(c.branchSlug));

  return {
    branches: branchRows.map((b) => ({ slug: b.slug })),
    categories,
  };
}

export function buildSitemapXml(data: SitemapData, baseUrl: string): string {
  const entries: SitemapEntry[] = [];

  entries.push({ loc: `${baseUrl}/`, changefreq: "daily", priority: 1.0 });

  for (const branch of data.branches) {
    entries.push({ loc: `${baseUrl}/${branch.slug}`, changefreq: "daily", priority: 0.9 });

    for (const category of data.categories) {
      if (category.branchSlug !== branch.slug) continue;
      entries.push({
        loc: `${baseUrl}/${branch.slug}/category/${category.id}`,
        changefreq: "weekly",
        priority: 0.7,
      });
    }
  }

  const urls = entries
    .map((entry) => {
      const esc = entry.loc.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      return `  <url>\n    <loc>${esc}</loc>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority.toFixed(1)}</priority>\n  </url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}
