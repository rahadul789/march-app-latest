import { create } from "zustand";
import { persist } from "zustand/middleware";

import { demoUser } from "@/src/data/customer-home";
import {
  createCurrentLocationPlaceholder,
  createSavedLocationLabel,
  CURRENT_LOCATION_ID,
  MAX_SAVED_LOCATIONS,
} from "@/src/lib/location";
import { appPersistStorage } from "@/src/store/persist-storage";
import type { Address } from "@/src/types/models";

type ActiveAddressSource = "current" | "saved";

type SaveAddressResult =
  | { ok: true; address: Address }
  | { ok: false; reason: "limit_reached" };

type LocationState = {
  savedAddresses: Address[];
  currentAddress: Address;
  activeAddressId: string;
  activeAddress: Address;
  activeAddressSource: ActiveAddressSource;
  draftAddress: Address | null;
  draftSource: ActiveAddressSource | null;
  setCurrentLocationAddress: (address: Address) => void;
  setActiveAddress: (addressId: string) => void;
  activateCurrentLocation: () => void;
  deleteSavedAddress: (addressId: string) => void;
  setDraftAddress: (address: Address, source: ActiveAddressSource) => void;
  clearDraftAddress: () => void;
  confirmAddress: (address: Address, source: ActiveAddressSource) => void;
  saveAddress: (
    address: Address,
    options?: {
      activate?: boolean;
    },
  ) => SaveAddressResult;
};

const initialSavedAddresses = demoUser.savedAddresses.slice(0, MAX_SAVED_LOCATIONS);
const initialCurrentAddress = createCurrentLocationPlaceholder(
  demoUser.savedAddresses[0].location,
);

function isCustomSavedLabel(label: string) {
  const normalized = label.trim().toLowerCase();
  return normalized.length > 0 && normalized !== "saved place";
}

export const useLocationStore = create<LocationState>()(
  persist(
    (set, get) => ({
      savedAddresses: initialSavedAddresses,
      currentAddress: initialCurrentAddress,
      activeAddressId: CURRENT_LOCATION_ID,
      activeAddress: initialCurrentAddress,
      activeAddressSource: "current",
      draftAddress: null,
      draftSource: null,
      setCurrentLocationAddress: (address) => {
        set((state) => ({
          currentAddress: address,
          activeAddress:
            state.activeAddressSource === "current" ? address : state.activeAddress,
          activeAddressId:
            state.activeAddressSource === "current"
              ? CURRENT_LOCATION_ID
              : state.activeAddressId,
        }));
      },
      setActiveAddress: (addressId) => {
        const nextAddress = get().savedAddresses.find((address) => address.id === addressId);

        if (!nextAddress) {
          return;
        }

        set({
          activeAddressId: addressId,
          activeAddress: nextAddress,
          activeAddressSource: "saved",
        });
      },
      activateCurrentLocation: () => {
        const currentAddress = get().currentAddress;

        set({
          activeAddressId: CURRENT_LOCATION_ID,
          activeAddress: currentAddress,
          activeAddressSource: "current",
        });
      },
      deleteSavedAddress: (addressId) => {
        set((state) => {
          const nextSavedAddresses = state.savedAddresses.filter(
            (address) => address.id !== addressId,
          );
          const removedWasActive = state.activeAddressId === addressId;

          return {
            savedAddresses: nextSavedAddresses,
            activeAddressId: removedWasActive ? CURRENT_LOCATION_ID : state.activeAddressId,
            activeAddress: removedWasActive ? state.currentAddress : state.activeAddress,
            activeAddressSource: removedWasActive ? "current" : state.activeAddressSource,
          };
        });
      },
      setDraftAddress: (address, source) => {
        set({
          draftAddress: address,
          draftSource: source,
        });
      },
      clearDraftAddress: () => {
        set({
          draftAddress: null,
          draftSource: null,
        });
      },
      confirmAddress: (address, source) => {
        if (source === "current") {
          set({
            currentAddress: address,
            activeAddressId: CURRENT_LOCATION_ID,
            activeAddress: address,
            activeAddressSource: "current",
            draftAddress: null,
            draftSource: null,
          });
          return;
        }

        const existingSaved = get().savedAddresses.find((item) => item.id === address.id);
        const savedAddress = existingSaved ?? {
          ...address,
          label: address.label || createSavedLocationLabel(get().savedAddresses.length),
        };

        set({
          activeAddressId: savedAddress.id,
          activeAddress: savedAddress,
          activeAddressSource: "saved",
          draftAddress: null,
          draftSource: null,
        });
      },
      saveAddress: (address, options) => {
        const shouldActivate = options?.activate ?? true;
        const existingSaved = get().savedAddresses.find((item) => item.id === address.id);

        if (existingSaved) {
          const nextAddress = {
            ...existingSaved,
            ...address,
          };

          set((state) => {
            const isCurrentlyActive = state.activeAddressId === nextAddress.id;

            return {
              savedAddresses: state.savedAddresses.map((item) =>
                item.id === address.id ? nextAddress : item,
              ),
              activeAddressId:
                shouldActivate || isCurrentlyActive
                  ? nextAddress.id
                  : state.activeAddressId,
              activeAddress:
                shouldActivate || isCurrentlyActive ? nextAddress : state.activeAddress,
              activeAddressSource:
                shouldActivate || isCurrentlyActive ? "saved" : state.activeAddressSource,
              draftAddress: null,
              draftSource: null,
            };
          });

          return { ok: true, address: nextAddress };
        }

        if (get().savedAddresses.length >= MAX_SAVED_LOCATIONS) {
          return { ok: false, reason: "limit_reached" };
        }

        const nextAddress = {
          ...address,
          id: `saved-${Date.now()}`,
          label: isCustomSavedLabel(address.label)
            ? address.label
            : createSavedLocationLabel(get().savedAddresses.length),
        };

        set((state) => ({
          savedAddresses: [nextAddress, ...state.savedAddresses],
          activeAddressId: shouldActivate ? nextAddress.id : state.activeAddressId,
          activeAddress: shouldActivate ? nextAddress : state.activeAddress,
          activeAddressSource: shouldActivate ? "saved" : state.activeAddressSource,
          draftAddress: null,
          draftSource: null,
        }));

        return { ok: true, address: nextAddress };
      },
    }),
    {
      name: "omt-location-store",
      storage: appPersistStorage,
      partialize: (state) => ({
        savedAddresses: state.savedAddresses,
        currentAddress: state.currentAddress,
        activeAddressId: state.activeAddressId,
        activeAddress: state.activeAddress,
        activeAddressSource: state.activeAddressSource,
      }),
    },
  ),
);
