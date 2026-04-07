import {
  addOnGroupMap,
  menuItemMap,
  variantGroupMap,
} from "@/src/data/customer-home";
import type {
  Address,
  CartItem,
  CartPricing,
  Order,
  PaymentMethod,
  Restaurant,
} from "@/src/types/models";

export function buildOrderFromCart({
  restaurant,
  items,
  pricing,
  paymentMethod,
  address,
  note,
  deliveryPreferences,
}: {
  restaurant: Restaurant;
  items: CartItem[];
  pricing: CartPricing;
  paymentMethod: PaymentMethod;
  address: Address;
  note?: string;
  deliveryPreferences?: {
    contactless: boolean;
    riderTip: number;
  };
}): Order {
  return {
    id: `order-${Date.now()}`,
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    restaurantSlug: restaurant.slug,
    items: items.map((item) => {
      const menuItem = menuItemMap[item.menuItemId];
      const addOnPrice = item.selectedAddOns.reduce(
        (total, selected) =>
          total +
          (addOnGroupMap[selected.groupId]?.options.find(
            (option) => option.id === selected.optionId,
          )?.price ?? 0),
        0,
      );
      const variantPrice = item.selectedVariants.reduce(
        (total, selected) =>
          total +
          (variantGroupMap[selected.groupId]?.options.find(
            (option) => option.id === selected.optionId,
          )?.priceDelta ?? 0),
        0,
      );

      return {
        id: item.id,
        menuItemId: item.menuItemId,
        name: menuItem?.name ?? "Menu item",
        quantity: item.quantity,
        image: menuItem?.image ?? restaurant.logo,
        unitPrice:
          (menuItem?.discountedPrice ?? menuItem?.basePrice ?? 0) +
          addOnPrice +
          variantPrice,
        selectedAddOns: item.selectedAddOns,
        selectedVariants: item.selectedVariants,
      };
    }),
    pricing,
    paymentMethod,
    status: "placed",
    address,
    note: note || undefined,
    deliveryPreferences,
    placedAt: new Date().toISOString(),
  };
}
