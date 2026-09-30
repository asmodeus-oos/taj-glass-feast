import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/staff/products")({
  head: () => ({
    meta: [
      { title: "Products Catalog — Staff Portal" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: StaffProductsPage,
});

function StaffProductsPage() {
  return (
    <div>
      <h1 className="text-xl font-black">Products Catalog</h1>
    </div>
  );
}
