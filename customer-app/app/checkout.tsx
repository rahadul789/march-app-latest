import { useEffect } from "react";
import { router } from "expo-router";

import { CheckoutScreen } from "@/src/screens/checkout-screen";
import { useAuthStore } from "@/src/store/auth-store";

export default function CheckoutRoute() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const phoneVerified = useAuthStore((state) => state.phoneVerified);
  const setPendingRedirect = useAuthStore((state) => state.setPendingRedirect);

  useEffect(() => {
    if (isAuthenticated) {
      if (phoneVerified) {
        return;
      }

      setPendingRedirect("/checkout");
      router.replace("/login-phone");
      return;
    }

    setPendingRedirect("/checkout");
    router.replace("/login");
  }, [isAuthenticated, phoneVerified, setPendingRedirect]);

  if (!isAuthenticated || !phoneVerified) {
    return null;
  }

  return <CheckoutScreen />;
}
