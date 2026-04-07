import { colors } from "@/src/theme";
import type { PaymentMethod, OrderStatus } from "@/src/types/models";

export const orderStatusSteps: OrderStatus[] = [
  "placed",
  "confirmed",
  "preparing",
  "picked_up",
  "delivered",
];

export const orderStatusMeta: Record<
  OrderStatus,
  {
    label: string;
    shortLabel: string;
    description: string;
    color: string;
    icon:
      | "receipt-outline"
      | "checkmark-done-circle-outline"
      | "restaurant-outline"
      | "bicycle-outline"
      | "home-outline"
      | "close-circle-outline"
      | "storefront-outline";
  }
> = {
  placed: {
    label: "Order placed",
    shortLabel: "Placed",
    description: "We have your order and the restaurant is about to confirm it.",
    color: colors.rose,
    icon: "receipt-outline",
  },
  confirmed: {
    label: "Restaurant confirmed",
    shortLabel: "Confirmed",
    description: "The kitchen has accepted your order and is getting started.",
    color: colors.sky,
    icon: "checkmark-done-circle-outline",
  },
  preparing: {
    label: "Preparing food",
    shortLabel: "Preparing",
    description: "Your items are being prepared fresh right now.",
    color: colors.amber,
    icon: "restaurant-outline",
  },
  picked_up: {
    label: "Picked up by rider",
    shortLabel: "Picked up",
    description: "Your rider has the order and is heading your way.",
    color: colors.mint,
    icon: "bicycle-outline",
  },
  delivered: {
    label: "Delivered",
    shortLabel: "Delivered",
    description: "The order reached your location successfully.",
    color: colors.success,
    icon: "home-outline",
  },
  cancelled_by_user: {
    label: "Cancelled by you",
    shortLabel: "You cancelled",
    description: "You cancelled this order before the restaurant accepted it.",
    color: colors.muted,
    icon: "close-circle-outline",
  },
  cancelled_by_restaurant: {
    label: "Cancelled by restaurant",
    shortLabel: "Restaurant cancelled",
    description: "The restaurant could not accept this order and cancelled it.",
    color: colors.coral,
    icon: "storefront-outline",
  },
};

export function isOrderCancelled(status: OrderStatus) {
  return status === "cancelled_by_user" || status === "cancelled_by_restaurant";
}

export function isOrderActive(status: OrderStatus) {
  return (
    status === "placed" ||
    status === "confirmed" ||
    status === "preparing" ||
    status === "picked_up"
  );
}

export function canUserCancelOrder(status: OrderStatus) {
  return status === "placed";
}

export function getOrderCancellationSupportCopy(
  status: OrderStatus,
  paymentMethod: PaymentMethod,
) {
  if (status === "cancelled_by_user") {
    return paymentMethod === "bkash"
      ? "Your bKash payment will return to the same wallet after the cancellation is processed."
      : "This was a cash on delivery order, so no payment was taken.";
  }

  if (status === "cancelled_by_restaurant") {
    return paymentMethod === "bkash"
      ? "The restaurant cancelled this order. Your bKash payment will be refunded to the same wallet."
      : "The restaurant cancelled this order before delivery. Since this was COD, you were not charged.";
  }

  return "";
}

export function getOrderProgress(status: OrderStatus) {
  switch (status) {
    case "placed":
      return 0.12;
    case "confirmed":
      return 0.3;
    case "preparing":
      return 0.58;
    case "picked_up":
      return 0.84;
    case "delivered":
      return 1;
    case "cancelled_by_user":
    case "cancelled_by_restaurant":
      return 0;
    default:
      return 0;
  }
}

export function getRemainingEtaMinutes(
  status: OrderStatus,
  estimatedDeliveryTimeMinutes: number,
) {
  if (status === "delivered" || isOrderCancelled(status)) {
    return 0;
  }

  return Math.max(
    6,
    Math.round(estimatedDeliveryTimeMinutes * (1 - getOrderProgress(status))),
  );
}
