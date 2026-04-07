import { restaurantOfferMap } from "@/src/data/customer-home";
import { formatCurrency } from "@/src/lib/format";
import type { RestaurantOffer } from "@/src/types/models";

export function getRestaurantOffers(restaurantId?: string | null) {
  if (!restaurantId) {
    return [];
  }

  return Object.values(restaurantOfferMap).filter(
    (offer) => offer.restaurantId === restaurantId && offer.isActive,
  );
}

export function getPrimaryRestaurantOffer(restaurantId?: string | null) {
  const offers = getRestaurantOffers(restaurantId);

  return offers.find((offer) => offer.applicationMode === "auto") ?? offers[0];
}

export function isOfferEligibleForSubtotal(
  offer: RestaurantOffer | undefined,
  subtotal: number,
) {
  if (!offer?.isActive) {
    return false;
  }

  return subtotal >= offer.minOrderAmount;
}

export function getOfferProgress(
  offer: RestaurantOffer | undefined,
  subtotal: number,
) {
  const threshold = offer?.thresholdAmount ?? offer?.minOrderAmount ?? 0;
  const safeThreshold = Math.max(threshold, 1);
  const progress = Math.max(0, Math.min(subtotal / safeThreshold, 1));
  const remaining = Math.max(safeThreshold - subtotal, 0);
  const isUnlocked = Boolean(offer && isOfferEligibleForSubtotal(offer, subtotal));

  return {
    thresholdAmount: safeThreshold,
    progress,
    remaining,
    isUnlocked,
  };
}

export function getOfferRewardText(offer: RestaurantOffer) {
  if (offer.discountType === "flat") {
    return `${formatCurrency(offer.discountValue)} off`;
  }

  if (offer.discountType === "percentage") {
    return `${offer.discountValue}% off`;
  }

  return "free delivery";
}

export function getOfferUnlockedText(offer: RestaurantOffer) {
  if (offer.discountType === "free_delivery") {
    return "Applied free delivery";
  }

  return `Applied ${getOfferRewardText(offer)}`;
}
