import * as Notifications from "expo-notifications";

import { ORDER_UPDATES_CHANNEL_ID } from "@/src/lib/push-notifications";
import { requestAndSyncPushNotifications } from "@/src/lib/push-registration-actions";
import { isOrderCancelled } from "@/src/lib/orders";
import { useProfileStore } from "@/src/store/profile-store";
import type { Order, OrderStatus } from "@/src/types/models";

type LifecycleEventKey =
  | "placed"
  | "confirmed"
  | "rejected"
  | "preparing"
  | "picked_up"
  | "arriving_soon"
  | "delivered"
  | "cancelled_by_user";

type ScheduledLifecycleEvent = {
  key: Exclude<LifecycleEventKey, "placed" | "rejected" | "cancelled_by_user">;
  afterMs: number;
};

const scheduledLifecycleEvents: ScheduledLifecycleEvent[] = [
  { key: "confirmed", afterMs: 5_000 },
  { key: "preparing", afterMs: 11_000 },
  { key: "picked_up", afterMs: 18_000 },
  { key: "arriving_soon", afterMs: 24_000 },
  { key: "delivered", afterMs: 28_000 },
];

const statusAnchorMs: Record<OrderStatus, number> = {
  placed: 0,
  confirmed: 5_000,
  preparing: 11_000,
  picked_up: 18_000,
  delivered: 28_000,
  cancelled_by_user: Number.POSITIVE_INFINITY,
  cancelled_by_restaurant: Number.POSITIVE_INFINITY,
};

export async function notifyOrderPlaced(order: Order) {
  if (!shouldManageLifecycleNotifications(order)) {
    return;
  }

  await ensurePushPermissionForOrderLifecycle();
  await presentLifecycleNotification(order, "placed");
  await scheduleUpcomingLifecycleNotifications(order);
}

export async function notifyOrderRejected(order: Order) {
  if (!shouldManageLifecycleNotifications(order)) {
    return;
  }

  await cancelScheduledLifecycleNotifications(order.id);
  await presentLifecycleNotification(order, "rejected");
}

export async function notifyOrderCancelledByUser(order: Order) {
  if (!shouldManageLifecycleNotifications(order)) {
    return;
  }

  await cancelScheduledLifecycleNotifications(order.id);
  await presentLifecycleNotification(order, "cancelled_by_user");
}

export async function syncUpcomingLifecycleNotifications(order: Order) {
  if (!shouldManageLifecycleNotifications(order)) {
    await cancelScheduledLifecycleNotifications(order.id);
    return;
  }

  if (isOrderCancelled(order.status) || order.status === "delivered") {
    await cancelScheduledLifecycleNotifications(order.id);
    return;
  }

  await scheduleUpcomingLifecycleNotifications(order);
}

export async function cancelAllScheduledLifecycleNotifications() {
  const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();

  await Promise.all(
    scheduledNotifications
      .filter((notification) => {
        const data = notification.content.data as Record<string, unknown> | undefined;
        return data?.kind === "order_lifecycle";
      })
      .map((notification) =>
        Notifications.cancelScheduledNotificationAsync(notification.identifier),
      ),
  );
}

async function scheduleUpcomingLifecycleNotifications(order: Order) {
  const permission = await Notifications.getPermissionsAsync();

  if (permission.status !== "granted") {
    return;
  }

  await cancelScheduledLifecycleNotifications(order.id);

  const currentAnchorMs = statusAnchorMs[order.status];

  for (const event of scheduledLifecycleEvents) {
    if (event.afterMs <= currentAnchorMs) {
      continue;
    }

    const seconds = Math.max(Math.round((event.afterMs - currentAnchorMs) / 1000), 1);
    const content = buildLifecycleNotificationContent(order, event.key);

    await Notifications.scheduleNotificationAsync({
      content,
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds,
        channelId: ORDER_UPDATES_CHANNEL_ID,
      },
    });
  }
}

async function presentLifecycleNotification(order: Order, eventKey: LifecycleEventKey) {
  const permission = await Notifications.getPermissionsAsync();

  if (permission.status !== "granted") {
    return;
  }

  await Notifications.scheduleNotificationAsync({
    content: buildLifecycleNotificationContent(order, eventKey),
    trigger: null,
  });
}

async function ensurePushPermissionForOrderLifecycle() {
  const permission = await Notifications.getPermissionsAsync();

  if (permission.status === "granted") {
    return true;
  }

  if (!permission.canAskAgain) {
    return false;
  }

  const result = await requestAndSyncPushNotifications();
  return result.ok;
}

function shouldManageLifecycleNotifications(order: Order) {
  return (
    !order.id.startsWith("order-demo-") &&
    useProfileStore.getState().orderUpdatesEnabled
  );
}

async function cancelScheduledLifecycleNotifications(orderId: string) {
  const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();

  await Promise.all(
    scheduledNotifications
      .filter((notification) => {
        const data = notification.content.data as Record<string, unknown> | undefined;
        return (
          data?.kind === "order_lifecycle" &&
          typeof data.orderId === "string" &&
          data.orderId === orderId
        );
      })
      .map((notification) =>
        Notifications.cancelScheduledNotificationAsync(notification.identifier),
      ),
  );
}

function buildLifecycleNotificationContent(
  order: Order,
  eventKey: LifecycleEventKey,
): Notifications.NotificationContentInput {
  const route =
    eventKey === "picked_up" ||
    eventKey === "arriving_soon"
      ? {
          screen: "order-tracking",
          orderId: order.id,
        }
      : {
          screen: "order-details",
          orderId: order.id,
        };

  const titleBody = getLifecycleCopy(order, eventKey);

  return {
    title: titleBody.title,
    body: titleBody.body,
      sound: "default",
      data: {
        kind: "order_lifecycle",
        category: "order",
        lifecycleEvent: eventKey,
        ...route,
      },
  };
}

function getLifecycleCopy(order: Order, eventKey: LifecycleEventKey) {
  switch (eventKey) {
    case "placed":
      return {
        title: "Order placed successfully",
        body: `${order.restaurantName} received your order and will review it shortly.`,
      };
    case "confirmed":
      return {
        title: "Restaurant accepted your order",
        body: `${order.restaurantName} confirmed the order and the kitchen is getting started.`,
      };
    case "rejected":
      return {
        title: "Restaurant rejected your order",
        body:
          order.paymentMethod === "bkash"
            ? `${order.restaurantName} could not accept the order. Your bKash payment will be refunded.`
            : `${order.restaurantName} could not accept the order. Since this was cash on delivery, you were not charged.`,
      };
    case "preparing":
      return {
        title: "Food is being prepared",
        body: `${order.restaurantName} is preparing your items fresh now.`,
      };
    case "picked_up":
      return {
        title: "Rider picked up your order",
        body: "Your order is now with the rider and live tracking is ready.",
      };
    case "arriving_soon":
      return {
        title: "Rider is nearly there",
        body: "Your rider is close to your location. Please stay ready for handoff.",
      };
    case "delivered":
      return {
        title: "Order delivered",
        body: `Your ${order.restaurantName} order has been delivered successfully.`,
      };
    case "cancelled_by_user":
      return {
        title: "Order cancelled",
        body: "Your order was cancelled before the restaurant accepted it.",
      };
    default:
      return {
        title: "Order update",
        body: `${order.restaurantName} sent a fresh update for your order.`,
      };
  }
}
