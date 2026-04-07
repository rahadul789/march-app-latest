import { create } from "zustand";
import { persist } from "zustand/middleware";

import { appPersistStorage } from "@/src/store/persist-storage";

type NotificationsState = {
  readNotificationIds: string[];
  runtimeNotifications: {
    id: string;
    title: string;
    subtitle: string;
    time: string;
    category: "order" | "promo" | "system";
    route?:
      | "/support"
      | "/notifications"
      | "/(tabs)/profile"
      | { pathname: "/orders/[id]"; params: { id: string } }
      | { pathname: "/orders/[id]/tracking"; params: { id: string } };
  }[];
  markAsRead: (notificationId: string) => void;
  markAllAsRead: (notificationIds: string[]) => void;
  upsertRuntimeNotification: (item: {
    id: string;
    title: string;
    subtitle: string;
    time: string;
    category: "order" | "promo" | "system";
    route?:
      | "/support"
      | "/notifications"
      | "/(tabs)/profile"
      | { pathname: "/orders/[id]"; params: { id: string } }
      | { pathname: "/orders/[id]/tracking"; params: { id: string } };
  }) => void;
};

export const useNotificationsStore = create<NotificationsState>()(
  persist(
    (set) => ({
      readNotificationIds: [],
      runtimeNotifications: [],
      markAsRead: (notificationId) => {
        if (!notificationId) {
          return;
        }

        set((state) => {
          if (state.readNotificationIds.includes(notificationId)) {
            return state;
          }

          return {
            readNotificationIds: [...state.readNotificationIds, notificationId],
          };
        });
      },
      markAllAsRead: (notificationIds) =>
        set((state) => ({
          readNotificationIds: Array.from(
            new Set([...state.readNotificationIds, ...notificationIds]),
          ),
        })),
      upsertRuntimeNotification: (item) =>
        set((state) => {
          const existing = state.runtimeNotifications.find(
            (notification) => notification.id === item.id,
          );

          if (existing) {
            return {
              runtimeNotifications: state.runtimeNotifications.map(
                (notification) =>
                  notification.id === item.id ? item : notification,
              ),
            };
          }

          return {
            runtimeNotifications: [item, ...state.runtimeNotifications].slice(0, 12),
          };
        }),
    }),
    {
      name: "omt-notifications-store",
      storage: appPersistStorage,
    },
  ),
);
