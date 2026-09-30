import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/staff/categories")({
  head: () => ({
    meta: [
      { title: "Categories — Staff Portal" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: StaffCategoriesPage,
});

function StaffCategoriesPage() {
  return (
    <div>
      <h1 className="text-xl font-black">Categories Management</h1>
    </div>
  );
}
