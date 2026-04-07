import { create } from "zustand";
import { persist } from "zustand/middleware";

import { demoUser } from "@/src/data/customer-home";
import { appPersistStorage } from "@/src/store/persist-storage";
import type { Order, RatingReview } from "@/src/types/models";

type ReviewState = {
  reviews: RatingReview[];
  submitReview: (input: {
    order: Order;
    score: number;
    reviewText: string;
    createdAt?: string;
  }) => void;
};

export const useReviewStore = create<ReviewState>()(
  persist(
    (set) => ({
      reviews: [],
      submitReview: ({ order, score, reviewText, createdAt }) =>
        set((state) => {
          const nextReview: RatingReview = {
            id: `review-${order.id}`,
            orderId: order.id,
            restaurantId: order.restaurantId,
            userId: demoUser.id,
            score,
            reviewText,
            createdAt: createdAt ?? new Date().toISOString(),
            isVisible: true,
            isReported: false,
          };

          return {
            reviews: [
              nextReview,
              ...state.reviews.filter((review) => review.orderId !== order.id),
            ],
          };
        }),
    }),
    {
      name: "omt-review-store",
      storage: appPersistStorage,
    },
  ),
);
