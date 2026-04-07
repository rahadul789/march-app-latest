import { create } from "zustand";
import { persist } from "zustand/middleware";

import { demoUser } from "@/src/data/customer-home";
import {
  notifyOrderCancelledByUser,
  notifyOrderPlaced,
  notifyOrderRejected,
  syncUpcomingLifecycleNotifications,
} from "@/src/lib/order-notifications";
import { isOrderActive, isOrderCancelled } from "@/src/lib/orders";
import { appPersistStorage } from "@/src/store/persist-storage";
import type {
  Order,
  OrderIssueCategory,
  OrderReview,
  OrderStatus,
} from "@/src/types/models";

type OrderState = {
  orders: Order[];
  placeOrder: (order: Order) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  submitOrderReview: (orderId: string, review: OrderReview) => void;
  cancelOrderByUser: (orderId: string, reason?: string) => void;
  reportOrderIssue: (
    orderId: string,
    issue: { category: OrderIssueCategory; details?: string },
  ) => void;
};

const orderProgressTimers = new Map<string, ReturnType<typeof setTimeout>[]>();
const progressSequence: { status: OrderStatus; afterMs: number }[] = [
  { status: "confirmed", afterMs: 5_000 },
  { status: "preparing", afterMs: 11_000 },
  { status: "picked_up", afterMs: 18_000 },
  { status: "delivered", afterMs: 28_000 },
];

function clearOrderProgressTimers(orderId: string) {
  const timers = orderProgressTimers.get(orderId);

  timers?.forEach((timerId) => clearTimeout(timerId));
  orderProgressTimers.delete(orderId);
}

function scheduleOrderProgress(
  orderId: string,
  updateOrderStatus: (orderId: string, status: OrderStatus) => void,
) {
  clearOrderProgressTimers(orderId);
  scheduleOrderProgressFromStatus(orderId, "placed", updateOrderStatus);
}

function scheduleOrderProgressFromStatus(
  orderId: string,
  currentStatus: OrderStatus,
  updateOrderStatus: (orderId: string, status: OrderStatus) => void,
) {
  clearOrderProgressTimers(orderId);

  const currentIndex =
    currentStatus === "placed"
      ? -1
      : progressSequence.findIndex((step) => step.status === currentStatus);

  if (currentStatus === "delivered" || isOrderCancelled(currentStatus)) {
    return;
  }

  const previousAfterMs =
    currentIndex >= 0 ? progressSequence[currentIndex]?.afterMs ?? 0 : 0;

  const timers = progressSequence
    .filter((_, index) => index > currentIndex)
    .map(({ afterMs, status }) =>
      setTimeout(() => {
        updateOrderStatus(orderId, status);

        if (status === "delivered") {
          clearOrderProgressTimers(orderId);
        }
      }, Math.max(afterMs - previousAfterMs, 1_000)),
    );

  orderProgressTimers.set(orderId, timers);
}

const demoOrders: Order[] = [
  {
    id: "order-demo-active",
    restaurantId: "restaurant-green-bowl",
    restaurantName: "Green Bowl Studio",
    restaurantSlug: "green-bowl-studio",
    items: [
      {
        id: "snapshot-green-bowl",
        menuItemId: "item-green-protein-bowl",
        name: "Green Protein Bowl",
        quantity: 1,
        image:
          "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=80",
        unitPrice: 349,
        selectedAddOns: [
          { groupId: "addon-bowl-base", optionId: "base-brown-rice" },
          { groupId: "addon-bowl-protein", optionId: "protein-chicken" },
        ],
        selectedVariants: [
          { groupId: "variant-bowl-size", optionId: "bowl-size-regular" },
        ],
      },
    ],
    pricing: {
      subtotal: 349,
      deliveryFee: 29,
      discount: 0,
      total: 378,
    },
    paymentMethod: "cod",
    status: "preparing",
    address: demoUser.savedAddresses[1],
    note: "Call once you reach the gate.",
    placedAt: "2026-04-04T08:18:00.000Z",
  },
  {
    id: "order-demo-cancelled-restaurant",
    restaurantId: "restaurant-kacchi-club",
    restaurantName: "Kacchi Club",
    restaurantSlug: "kacchi-club",
    items: [
      {
        id: "snapshot-kacchi-family-pack",
        menuItemId: "item-kacchi-family-pack",
        name: "Family Kacchi Pack",
        quantity: 1,
        image:
          "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80",
        unitPrice: 799,
        selectedAddOns: [],
        selectedVariants: [],
      },
    ],
    pricing: {
      subtotal: 799,
      deliveryFee: 49,
      discount: 0,
      total: 848,
    },
    paymentMethod: "cod",
    status: "cancelled_by_restaurant",
    address: demoUser.savedAddresses[2],
    note: "Please call before arriving.",
    cancellationReason:
      "The restaurant could not accept the order because the kitchen was at capacity.",
    placedAt: "2026-04-02T20:10:00.000Z",
  },
  {
    id: "order-demo-delivered",
    restaurantId: "restaurant-burger-lab",
    restaurantName: "Burger Lab Dhaka",
    restaurantSlug: "burger-lab-dhaka",
    items: [
      {
        id: "snapshot-double-smash",
        menuItemId: "item-lab-smash",
        name: "Double Smash Lab",
        quantity: 1,
        image:
          "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1200&q=80",
        unitPrice: 329,
        selectedAddOns: [
          { groupId: "addon-burger-bun", optionId: "bun-classic" },
          { groupId: "addon-burger-lab-extras", optionId: "extra-cheese" },
        ],
        selectedVariants: [
          { groupId: "variant-burger-size", optionId: "burger-size-regular" },
        ],
      },
      {
        id: "snapshot-loaded-fries",
        menuItemId: "item-lab-loaded-fries",
        name: "Loaded Lab Fries",
        quantity: 1,
        image:
          "https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?auto=format&fit=crop&w=1200&q=80",
        unitPrice: 189,
        selectedAddOns: [],
        selectedVariants: [],
      },
    ],
    pricing: {
      subtotal: 518,
      deliveryFee: 39,
      discount: 50,
      total: 507,
    },
    paymentMethod: "bkash",
    status: "delivered",
    address: demoUser.savedAddresses[0],
    note: "Leave it with the security desk if I am not reachable.",
    placedAt: "2026-04-03T18:42:00.000Z",
  },
];

export const useOrderStore = create<OrderState>()(
  persist(
    (set) => ({
      orders: demoOrders,
      placeOrder: (order) =>
        set((state) => {
          scheduleOrderProgress(order.id, (targetOrderId, status) => {
            useOrderStore.getState().updateOrderStatus(targetOrderId, status);
          });
          void notifyOrderPlaced(order);

          return {
            orders: [order, ...state.orders],
          };
        }),
      updateOrderStatus: (orderId, status) =>
        set((state) => {
          const existingOrder = state.orders.find((order) => order.id === orderId);

          if (status === "delivered" || isOrderCancelled(status)) {
            clearOrderProgressTimers(orderId);
          }

          if (existingOrder) {
            const nextOrder = { ...existingOrder, status };

            if (status === "cancelled_by_restaurant") {
              void notifyOrderRejected(nextOrder);
            } else {
              void syncUpcomingLifecycleNotifications(nextOrder);
            }
          }

          return {
            orders: state.orders.map((order) =>
              order.id === orderId ? { ...order, status } : order,
            ),
          };
        }),
      submitOrderReview: (orderId, review) =>
        set((state) => ({
          orders: state.orders.map((order) =>
            order.id === orderId ? { ...order, review } : order,
          ),
        })),
      cancelOrderByUser: (orderId, reason) =>
        set((state) => {
          clearOrderProgressTimers(orderId);
          const existingOrder = state.orders.find((order) => order.id === orderId);

          if (existingOrder && existingOrder.status === "placed") {
            void notifyOrderCancelledByUser({
              ...existingOrder,
              status: "cancelled_by_user",
              cancellationReason:
                reason?.trim() ||
                "You cancelled this order before the restaurant accepted it.",
            });
          }

          return {
            orders: state.orders.map((order) =>
              order.id === orderId && order.status === "placed"
                ? {
                    ...order,
                    status: "cancelled_by_user",
                    cancellationReason:
                      reason?.trim() ||
                      "You cancelled this order before the restaurant accepted it.",
                  }
                : order,
            ),
          };
        }),
      reportOrderIssue: (orderId, issue) =>
        set((state) => ({
          orders: state.orders.map((order) =>
            order.id === orderId
              ? {
                  ...order,
                  reportedIssue: {
                    category: issue.category,
                    details: issue.details?.trim() || undefined,
                    createdAt: new Date().toISOString(),
                  },
                }
              : order,
          ),
        })),
    }),
    {
      name: "omt-order-store",
      storage: appPersistStorage,
      partialize: (state) => ({
        orders: state.orders,
      }),
      onRehydrateStorage: () => (state) => {
        state?.orders
          .filter((order) => isOrderActive(order.status))
          .forEach((order) => {
            scheduleOrderProgressFromStatus(
              order.id,
              order.status,
              (targetOrderId, status) => {
                useOrderStore.getState().updateOrderStatus(targetOrderId, status);
              },
            );
            void syncUpcomingLifecycleNotifications(order);
          });
      },
    },
  ),
);
