import * as Haptics from "expo-haptics";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { appPersistStorage } from "@/src/store/persist-storage";

type FavoritesState = {
  favoriteRestaurantIds: string[];
  toggleFavorite: (restaurantId: string) => void;
};

export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set) => ({
      favoriteRestaurantIds: ["restaurant-burger-lab"],
      toggleFavorite: (restaurantId) => {
        void Haptics.selectionAsync();

        set((state) => {
          const exists = state.favoriteRestaurantIds.includes(restaurantId);

          return {
            favoriteRestaurantIds: exists
              ? state.favoriteRestaurantIds.filter((id) => id !== restaurantId)
              : [...state.favoriteRestaurantIds, restaurantId],
          };
        });
      },
    }),
    {
      name: "omt-favorites-store",
      storage: appPersistStorage,
    },
  ),
);
