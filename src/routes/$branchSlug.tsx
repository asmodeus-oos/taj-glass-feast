import { useQuery } from "@tanstack/react-query";
import { Outlet, createFileRoute, useLocation } from "@tanstack/react-router";

import { Ambient } from "@/components/Ambient";
import { CartBar } from "@/components/CartBar";
import { Header } from "@/components/Header";
import { ItemDetail } from "@/components/ItemDetail";
import { SearchOverlay } from "@/components/SearchOverlay";
import { StorefrontProvider } from "@/components/storefront";
import { branchQuery, menuQuery } from "@/lib/menu";

export const Route = createFileRoute("/$branchSlug")({
  component: BranchLayout,
});

function BranchLayout() {
  const { branchSlug } = Route.useParams();
  const branch = useQuery(branchQuery(branchSlug));
  const menu = useQuery(menuQuery(branch.data?.id));
  const { pathname } = useLocation();
  const isRoot = pathname.replace(/\/$/, "") === `/${branchSlug}`;

  return (
    <StorefrontProvider branchSlug={branchSlug}>
      <Ambient />
      <div className="min-h-screen pb-28 lg:pb-8">
        <Header showBack={!isRoot} />
        <Outlet />
      </div>
      <CartBar />
      <ItemDetail />
      <SearchOverlay menu={menu.data} />
    </StorefrontProvider>
  );
}
