import { create } from "zustand";
import { persist } from "zustand/middleware";

import { appPersistStorage } from "@/src/store/persist-storage";

const MAX_RECENTLY_VIEWED = 5;

type RecentlyViewedStore = {
  recentRestaurantIds: string[];
  markRestaurantViewed: (restaurantId: string) => void;
  clearRecentlyViewed: () => void;
};

export const useRecentlyViewedStore = create<RecentlyViewedStore>()(
  persist(
    (set) => ({
      recentRestaurantIds: [],
      markRestaurantViewed: (restaurantId) => {
        if (!restaurantId) {
          return;
        }

        set((state) => {
          const deduped = state.recentRestaurantIds.filter((id) => id !== restaurantId);

          return {
            recentRestaurantIds: [restaurantId, ...deduped].slice(
              0,
              MAX_RECENTLY_VIEWED,
            ),
          };
        });
      },
      clearRecentlyViewed: () => set({ recentRestaurantIds: [] }),
    }),
    {
      name: "omt-recently-viewed-store",
      storage: appPersistStorage,
    },
  ),
);
