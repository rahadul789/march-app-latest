import { create } from "zustand";
import { persist } from "zustand/middleware";

import { appPersistStorage } from "@/src/store/persist-storage";

const MAX_RECENT_SEARCHES = 6;

type SearchStore = {
  recentSearches: string[];
  addRecentSearch: (query: string) => void;
  removeRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
};

export const useSearchStore = create<SearchStore>()(
  persist(
    (set) => ({
      recentSearches: ["Burger", "Healthy bowl", "Coffee"],
      addRecentSearch: (query) => {
        const normalized = query.trim();

        if (!normalized) {
          return;
        }

        set((state) => {
          const deduped = state.recentSearches.filter(
            (item) => item.toLowerCase() !== normalized.toLowerCase(),
          );

          return {
            recentSearches: [normalized, ...deduped].slice(0, MAX_RECENT_SEARCHES),
          };
        });
      },
      removeRecentSearch: (query) =>
        set((state) => ({
          recentSearches: state.recentSearches.filter((item) => item !== query),
        })),
      clearRecentSearches: () => set({ recentSearches: [] }),
    }),
    {
      name: "omt-search-store",
      storage: appPersistStorage,
    },
  ),
);
