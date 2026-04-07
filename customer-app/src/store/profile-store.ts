import { create } from "zustand";
import { persist } from "zustand/middleware";

import { appPersistStorage } from "@/src/store/persist-storage";
import type { PaymentMethod } from "@/src/types/models";

export type AppLanguage = "English" | "Bangla";

type ProfileState = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  language: AppLanguage;
  preferredPaymentMethod: PaymentMethod;
  orderUpdatesEnabled: boolean;
  promoAlertsEnabled: boolean;
  setPersonalInfo: (input: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  }) => void;
  setLanguage: (language: AppLanguage) => void;
  setPreferredPaymentMethod: (method: PaymentMethod) => void;
  toggleOrderUpdates: () => void;
  togglePromoAlerts: () => void;
};

export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      language: "English",
      preferredPaymentMethod: "bkash",
      orderUpdatesEnabled: true,
      promoAlertsEnabled: false,
      setPersonalInfo: ({ firstName, lastName, email, phone }) => {
        set({ firstName, lastName, email, phone });
      },
      setLanguage: (language) => {
        set({ language });
      },
      setPreferredPaymentMethod: (method) => {
        set({ preferredPaymentMethod: method });
      },
      toggleOrderUpdates: () =>
        set((state) => ({ orderUpdatesEnabled: !state.orderUpdatesEnabled })),
      togglePromoAlerts: () =>
        set((state) => ({ promoAlertsEnabled: !state.promoAlertsEnabled })),
    }),
    {
      name: "omt-profile-store",
      storage: appPersistStorage,
    },
  ),
);
