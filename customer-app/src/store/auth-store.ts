import { create } from "zustand";
import { persist } from "zustand/middleware";

import { isValidOtp } from "@/src/lib/validation";
import { appPersistStorage } from "@/src/store/persist-storage";
import { useProfileStore } from "@/src/store/profile-store";

export type AuthMethod = "google" | "phone";
export type AuthRedirect =
  | "/checkout"
  | "/"
  | "/(tabs)/orders"
  | "/(tabs)/profile";

type PendingProfilePayload = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
};

type VerificationContext = "sign-in" | "add-phone" | "change-phone";

type AuthState = {
  isAuthenticated: boolean;
  phoneVerified: boolean;
  authMethod?: AuthMethod;
  pendingRedirect?: AuthRedirect;
  pendingPhoneNumber?: string;
  verificationContext?: VerificationContext;
  pendingProfilePayload?: PendingProfilePayload;
  setPendingRedirect: (target?: AuthRedirect) => void;
  signInWithGoogle: () => AuthRedirect | undefined;
  signOut: () => void;
  startPhoneVerification: (input: {
    phone: string;
    context?: VerificationContext;
    redirect?: AuthRedirect;
    pendingProfilePayload?: PendingProfilePayload;
  }) => void;
  completePhoneVerification: (otp: string) => {
    ok: boolean;
    target?: AuthRedirect;
    context?: VerificationContext;
  };
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      isAuthenticated: false,
      phoneVerified: false,
      authMethod: undefined,
      pendingRedirect: undefined,
      pendingPhoneNumber: undefined,
      verificationContext: undefined,
      pendingProfilePayload: undefined,
      setPendingRedirect: (target) => {
        set({ pendingRedirect: target });
      },
      signInWithGoogle: () => {
        const target = get().pendingRedirect;
        const profileState = useProfileStore.getState();
        profileState.setPersonalInfo({
          firstName: profileState.firstName || "Ariana",
          lastName: profileState.lastName || "Rahman",
          email: profileState.email || "ariana.rahman@example.com",
          phone: "",
        });

        set({
          isAuthenticated: true,
          phoneVerified: false,
          authMethod: "google",
          pendingRedirect: undefined,
          pendingPhoneNumber: undefined,
          verificationContext: undefined,
          pendingProfilePayload: undefined,
        });
        return target;
      },
      signOut: () => {
        set({
          isAuthenticated: false,
          phoneVerified: false,
          authMethod: undefined,
          pendingRedirect: undefined,
          pendingPhoneNumber: undefined,
          verificationContext: undefined,
          pendingProfilePayload: undefined,
        });
      },
      startPhoneVerification: ({
        phone,
        context = "sign-in",
        redirect,
        pendingProfilePayload,
      }) => {
        set((state) => ({
          pendingPhoneNumber: phone,
          verificationContext: context,
          pendingRedirect: redirect ?? state.pendingRedirect,
          pendingProfilePayload,
        }));
      },
      completePhoneVerification: (otp) => {
        if (!isValidOtp(otp)) {
          return { ok: false as const };
        }

        const {
          verificationContext,
          pendingPhoneNumber,
          pendingRedirect,
          pendingProfilePayload,
        } = get();

        if (!pendingPhoneNumber || !verificationContext) {
          return { ok: false as const };
        }

        const profileState = useProfileStore.getState();

        if (verificationContext === "change-phone" && pendingProfilePayload) {
          useProfileStore.getState().setPersonalInfo(pendingProfilePayload);
        } else {
          profileState.setPersonalInfo({
            firstName: profileState.firstName,
            lastName: profileState.lastName,
            email: profileState.email,
            phone: pendingPhoneNumber,
          });
        }

        set({
          isAuthenticated: true,
          phoneVerified: true,
          authMethod:
            verificationContext === "sign-in" ? "phone" : get().authMethod ?? "google",
          pendingPhoneNumber: undefined,
          verificationContext: undefined,
          pendingProfilePayload: undefined,
          pendingRedirect: undefined,
        });

        return {
          ok: true as const,
          target: pendingRedirect,
          context: verificationContext,
        };
      },
    }),
    {
      name: "omt-auth-store",
      storage: appPersistStorage,
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
        phoneVerified: state.phoneVerified,
        authMethod: state.authMethod,
      }),
    },
  ),
);
