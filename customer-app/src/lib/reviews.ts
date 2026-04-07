import { demoUser, ratingsByRestaurant } from "@/src/data/customer-home";
import type { RatingReview, Restaurant } from "@/src/types/models";

export function getReviewerName(userId: string) {
  if (userId === demoUser.id) {
    return `${demoUser.firstName} ${demoUser.lastName}`;
  }

  return "Verified foodie";
}

export function getReviewerInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function getRestaurantReviews(
  restaurantId: string,
  submittedReviews: RatingReview[],
) {
  const baseReviews = ratingsByRestaurant[restaurantId] ?? [];
  const localReviews = submittedReviews.filter(
    (review) => review.restaurantId === restaurantId && review.isVisible,
  );

  return [...localReviews, ...baseReviews].sort(
    (left, right) =>
      new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
  );
}

export function getRestaurantReviewSummary(
  restaurant: Restaurant,
  submittedReviews: RatingReview[],
) {
  const localReviews = submittedReviews.filter(
    (review) => review.restaurantId === restaurant.id && review.isVisible,
  );
  const totalCount = restaurant.ratingCount + localReviews.length;

  if (!totalCount) {
    return { average: 0, count: 0 };
  }

  const totalScore =
    restaurant.ratingAverage * restaurant.ratingCount +
    localReviews.reduce((sum, review) => sum + review.score, 0);

  return {
    average: totalScore / totalCount,
    count: totalCount,
  };
}
