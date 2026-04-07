import { AuthRequiredState } from "@/src/components/auth/auth-required-state";
import { OrdersScreen } from "@/src/screens/orders-screen";
import { useAuthStore } from "@/src/store/auth-store";

export default function OrdersTabScreen() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (!isAuthenticated) {
    return (
      <AuthRequiredState
        title="Log in to view your orders"
        subtitle="Your active deliveries, tracking, and past orders will show up here once you sign in."
        redirectTo="/(tabs)/orders"
      />
    );
  }

  return <OrdersScreen />;
}
