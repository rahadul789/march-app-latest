import * as Haptics from "expo-haptics";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import {
  addOnGroupMap,
  menuItemMap,
  restaurantOfferMap,
  restaurants,
  variantGroupMap,
} from "@/src/data/customer-home";
import {
  getPrimaryRestaurantOffer,
  isOfferEligibleForSubtotal,
} from "@/src/lib/cart-offers";
import { appPersistStorage } from "@/src/store/persist-storage";
import type {
  CartItem,
  CartPricing,
  CartSelectedOption,
  Order,
} from "@/src/types/models";

type AddCartItemInput = {
  menuItemId: string;
  quantity?: number;
  selectedAddOns?: CartSelectedOption[];
  selectedVariants?: CartSelectedOption[];
};

export type ReorderResult = {
  addedCount: number;
  skippedCount: number;
  skippedItems: string[];
};

type CartState = {
  restaurantId: string | null;
  items: CartItem[];
  pricing: CartPricing;
  appliedOfferId: string | null;
  cartNote: string;
  addItem: (input: AddCartItemInput) => void;
  replaceItem: (itemId: string, input: AddCartItemInput) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  setCartNote: (value: string) => void;
  applyVoucher: (offerId: string | null) => void;
  reorderFromOrder: (order: Order) => ReorderResult;
  clearCart: () => void;
};

const emptyPricing: CartPricing = {
  subtotal: 0,
  deliveryFee: 0,
  discount: 0,
  total: 0,
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      restaurantId: null,
      items: [],
      pricing: emptyPricing,
      appliedOfferId: null,
      cartNote: "",
      addItem: (input) => {
        const menuItem = menuItemMap[input.menuItemId];

        if (!menuItem) {
          return;
        }

        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

        set((state) => {
          const nextRestaurantId = menuItem.restaurantId;
          const sameRestaurantItems =
            state.restaurantId && state.restaurantId !== nextRestaurantId
              ? []
              : state.items;

          const nextItemId = createCartItemId(
            input.menuItemId,
            input.selectedAddOns ?? [],
            input.selectedVariants ?? [],
          );

          const existingItem = sameRestaurantItems.find((item) => item.id === nextItemId);

          const nextItems = existingItem
            ? sameRestaurantItems.map((item) =>
                item.id === nextItemId
                  ? {
                      ...item,
                      quantity: item.quantity + (input.quantity ?? 1),
                    }
                  : item,
              )
            : [
                ...sameRestaurantItems,
                {
                  id: nextItemId,
                  menuItemId: input.menuItemId,
                  quantity: input.quantity ?? 1,
                  selectedAddOns: input.selectedAddOns ?? [],
                  selectedVariants: input.selectedVariants ?? [],
                },
              ];

          const previousAppliedOfferId =
            state.appliedOfferId &&
            restaurantOfferMap[state.appliedOfferId]?.restaurantId === nextRestaurantId
              ? state.appliedOfferId
              : null;
          const appliedOfferId = resolveAppliedOfferId(
            nextRestaurantId,
            nextItems,
            previousAppliedOfferId,
          );
          triggerAutoOfferHaptic(previousAppliedOfferId, appliedOfferId);

          return {
            restaurantId: nextRestaurantId,
            items: nextItems,
            appliedOfferId,
            pricing: calculateCartPricing(nextRestaurantId, nextItems, appliedOfferId),
          };
        });
      },
      replaceItem: (itemId, input) => {
        const menuItem = menuItemMap[input.menuItemId];

        if (!menuItem) {
          return;
        }

        set((state) => {
          const filteredItems = state.items.filter((item) => item.id !== itemId);
          const nextItemId = createCartItemId(
            input.menuItemId,
            input.selectedAddOns ?? [],
            input.selectedVariants ?? [],
          );
          const existingItem = filteredItems.find((item) => item.id === nextItemId);

          const nextItems = existingItem
            ? filteredItems.map((item) =>
                item.id === nextItemId
                  ? {
                      ...item,
                      quantity: item.quantity + (input.quantity ?? 1),
                    }
                  : item,
              )
            : [
                ...filteredItems,
                {
                  id: nextItemId,
                  menuItemId: input.menuItemId,
                  quantity: input.quantity ?? 1,
                  selectedAddOns: input.selectedAddOns ?? [],
                  selectedVariants: input.selectedVariants ?? [],
                },
              ];

          const nextRestaurantId = nextItems[0]
            ? menuItemMap[nextItems[0].menuItemId]?.restaurantId ?? state.restaurantId
            : null;
          const appliedOfferId = nextRestaurantId
            ? resolveAppliedOfferId(nextRestaurantId, nextItems, state.appliedOfferId)
            : null;

          triggerAutoOfferHaptic(state.appliedOfferId, appliedOfferId);

          return {
            restaurantId: nextRestaurantId,
            items: nextItems,
            appliedOfferId,
            pricing: nextRestaurantId
              ? calculateCartPricing(nextRestaurantId, nextItems, appliedOfferId)
              : emptyPricing,
          };
        });
      },
      updateQuantity: (itemId, quantity) => {
        set((state) => {
          const nextItems = state.items
            .map((item) =>
              item.id === itemId
                ? {
                    ...item,
                    quantity,
                  }
                : item,
            )
            .filter((item) => item.quantity > 0);

          const nextRestaurantId = nextItems[0]
            ? menuItemMap[nextItems[0].menuItemId]?.restaurantId ?? state.restaurantId
            : null;
          const appliedOfferId = nextRestaurantId
            ? resolveAppliedOfferId(nextRestaurantId, nextItems, state.appliedOfferId)
            : null;

          triggerAutoOfferHaptic(state.appliedOfferId, appliedOfferId);

          return {
            restaurantId: nextRestaurantId,
            items: nextItems,
            appliedOfferId,
            pricing: nextRestaurantId
              ? calculateCartPricing(nextRestaurantId, nextItems, appliedOfferId)
              : emptyPricing,
          };
        });
      },
      setCartNote: (value) =>
        set({
          cartNote: value,
        }),
      applyVoucher: (offerId) => {
        const nextOffer = offerId ? restaurantOfferMap[offerId] : undefined;

        if (offerId && nextOffer?.applicationMode === "auto") {
          return;
        }

        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        set((state) => ({
          appliedOfferId: offerId,
          pricing: state.restaurantId
            ? calculateCartPricing(state.restaurantId, state.items, offerId)
            : emptyPricing,
        }));
      },
      reorderFromOrder: (order) => {
        const availableItems = order.items.filter((item) => {
          const menuItem = menuItemMap[item.menuItemId];
          return Boolean(menuItem?.isAvailable);
        });
        const skippedItems = order.items
          .filter((item) => {
            const menuItem = menuItemMap[item.menuItemId];
            return !menuItem || !menuItem.isAvailable;
          })
          .map((item) => item.name);

        const nextItems: CartItem[] = availableItems.map((item) => ({
          id: createCartItemId(
            item.menuItemId,
            item.selectedAddOns,
            item.selectedVariants,
          ),
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          selectedAddOns: item.selectedAddOns,
          selectedVariants: item.selectedVariants,
        }));

        const result: ReorderResult = {
          addedCount: nextItems.length,
          skippedCount: skippedItems.length,
          skippedItems,
        };

        if (nextItems.length) {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

          set(() => ({
            restaurantId: order.restaurantId,
            items: nextItems,
            pricing: calculateCartPricing(order.restaurantId, nextItems, null),
            appliedOfferId: null,
            cartNote: order.note ?? "",
          }));
        } else {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }

        return result;
      },
      clearCart: () =>
        set({
          restaurantId: null,
          items: [],
          pricing: emptyPricing,
          appliedOfferId: null,
          cartNote: "",
        }),
    }),
    {
      name: "omt-cart-store",
      storage: appPersistStorage,
      partialize: (state) => ({
        restaurantId: state.restaurantId,
        items: state.items,
        pricing: state.pricing,
        appliedOfferId: state.appliedOfferId,
        cartNote: state.cartNote,
      }),
    },
  ),
);

function calculateCartPricing(
  restaurantId: string,
  items: CartItem[],
  appliedOfferId: string | null,
) {
  const subtotal = items.reduce((total, item) => {
    const menuItem = menuItemMap[item.menuItemId];

    if (!menuItem) {
      return total;
    }

    const basePrice = menuItem.discountedPrice ?? menuItem.basePrice;
    const addOnPrice = getSelectedAddOnPrice(item.selectedAddOns);
    const variantPrice = getSelectedVariantPrice(item.selectedVariants);

    return total + (basePrice + addOnPrice + variantPrice) * item.quantity;
  }, 0);

  const restaurant = restaurants.find((item) => item.id === restaurantId);
  const baseDeliveryFee = restaurant?.deliveryFee ?? 0;
  const offer = appliedOfferId ? restaurantOfferMap[appliedOfferId] : undefined;

  let deliveryFee = baseDeliveryFee;
  let discount = 0;

  if (offer?.isActive && subtotal >= offer.minOrderAmount) {
    if (offer.discountType === "flat") {
      discount = offer.discountValue;
    }

    if (offer.discountType === "percentage") {
      discount = Math.round((subtotal * offer.discountValue) / 100);
      if (offer.maxDiscount) {
        discount = Math.min(discount, offer.maxDiscount);
      }
    }

    if (offer.discountType === "free_delivery") {
      deliveryFee = 0;
      discount = baseDeliveryFee;
    }
  }

  const total = Math.max(subtotal + deliveryFee - discount, 0);

  return {
    subtotal,
    deliveryFee,
    discount,
    total,
  };
}

function resolveAppliedOfferId(
  restaurantId: string,
  items: CartItem[],
  currentAppliedOfferId: string | null,
) {
  const currentOffer = currentAppliedOfferId
    ? restaurantOfferMap[currentAppliedOfferId]
    : undefined;

  const subtotal = items.reduce((total, item) => {
    const menuItem = menuItemMap[item.menuItemId];

    if (!menuItem) {
      return total;
    }

    const basePrice = menuItem.discountedPrice ?? menuItem.basePrice;
    const addOnPrice = getSelectedAddOnPrice(item.selectedAddOns);
    const variantPrice = getSelectedVariantPrice(item.selectedVariants);

    return total + (basePrice + addOnPrice + variantPrice) * item.quantity;
  }, 0);

  if (
    currentOffer?.restaurantId === restaurantId &&
    currentOffer.applicationMode === "code" &&
    isOfferEligibleForSubtotal(currentOffer, subtotal)
  ) {
    return currentAppliedOfferId;
  }

  const autoOffer = getPrimaryRestaurantOffer(restaurantId);

  if (!autoOffer || autoOffer.applicationMode !== "auto") {
    return currentOffer?.restaurantId === restaurantId ? currentAppliedOfferId : null;
  }

  return isOfferEligibleForSubtotal(autoOffer, subtotal) ? autoOffer.id : null;
}

function triggerAutoOfferHaptic(
  previousAppliedOfferId: string | null,
  nextAppliedOfferId: string | null,
) {
  if (!nextAppliedOfferId || previousAppliedOfferId === nextAppliedOfferId) {
    return;
  }

  const nextOffer = restaurantOfferMap[nextAppliedOfferId];

  if (nextOffer?.applicationMode !== "auto") {
    return;
  }

  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
}

function createCartItemId(
  menuItemId: string,
  selectedAddOns: CartSelectedOption[],
  selectedVariants: CartSelectedOption[],
) {
  const addOnKey = [...selectedAddOns]
    .sort((left, right) => left.optionId.localeCompare(right.optionId))
    .map((item) => item.optionId)
    .join("-");
  const variantKey = [...selectedVariants]
    .sort((left, right) => left.optionId.localeCompare(right.optionId))
    .map((item) => item.optionId)
    .join("-");

  return [menuItemId, addOnKey, variantKey].filter(Boolean).join("__");
}

function getSelectedAddOnPrice(selectedAddOns: CartSelectedOption[]) {
  return selectedAddOns.reduce((total, selectedOption) => {
    const group = addOnGroupMap[selectedOption.groupId];
    const option = group?.options.find((item) => item.id === selectedOption.optionId);

    return total + (option?.price ?? 0);
  }, 0);
}

function getSelectedVariantPrice(selectedVariants: CartSelectedOption[]) {
  return selectedVariants.reduce((total, selectedOption) => {
    const group = variantGroupMap[selectedOption.groupId];
    const option = group?.options.find((item) => item.id === selectedOption.optionId);

    return total + (option?.priceDelta ?? 0);
  }, 0);
}
