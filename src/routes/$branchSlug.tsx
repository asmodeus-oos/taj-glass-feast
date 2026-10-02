import { useQuery } from "@tanstack/react-query";
import { Outlet, createFileRoute, useLocation } from "@tanstack/react-router";

import { Ambient } from "@/components/Ambient";
import { CartBar } from "@/components/CartBar";
import { CartDrawer } from "@/components/CartDrawer";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ItemDetail } from "@/components/ItemDetail";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { SearchOverlay } from "@/components/SearchOverlay";
import { SupportFab } from "@/components/SupportFab";
import { StorefrontProvider } from "@/components/storefront";
import { branchQuery, menuQuery } from "@/lib/menu";
import { StaffAuthProvider } from "@/lib/staff-auth";

export const Route = createFileRoute("/$branchSlug")({
  loader: async ({ context: { queryClient }, params }) => {
    try {
      const branch = await queryClient.ensureQueryData(branchQuery(params.branchSlug));
      if (branch?.id) {
        queryClient.prefetchQuery(menuQuery(branch.id));
      }
    } catch {
      // Graceful fallback to in-component queries
    }
  },
  component: BranchLayout,
});

function BranchLayout() {
  const { branchSlug } = Route.useParams();
  const branch = useQuery(branchQuery(branchSlug));
  const menu = useQuery(menuQuery(branch.data?.id));
  const { pathname } = useLocation();
  const isRoot = pathname.replace(/\/$/, "") === `/${branchSlug}`;

  return (
    <StaffAuthProvider>
      <StorefrontProvider branchSlug={branchSlug}>
        <Ambient />
        <div className="min-h-dvh pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-0">
          <Header showBack={!isRoot} />
          <Outlet />
          <Footer branch={branch.data} branchSlug={branchSlug} />
        </div>
        <CartBar />
        <MobileBottomNav />
        <CartDrawer menu={menu.data} />
        <ItemDetail />
        <SearchOverlay menu={menu.data} />
        <SupportFab branchSlug={branchSlug} />
      </StorefrontProvider>
    </StaffAuthProvider>
  );
}
