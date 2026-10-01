import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60 * 5, // 5 minutes fresh data
        gcTime: 1000 * 60 * 30, // 30 minutes in-memory caching
        refetchOnWindowFocus: false, // Avoid redundant background requests
        refetchOnReconnect: "always",
        retry: 1,
      },
    },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreload: "intent", // Preload on link hover / tap intent
    defaultPreloadStaleTime: 1000 * 60 * 5,
    defaultPreloadDelay: 50,
  });

  return router;
};
