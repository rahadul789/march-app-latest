import { AuthRequiredState } from "@/src/components/auth/auth-required-state";
import { ProfileScreen } from "@/src/screens/profile-screen";
import { useAuthStore } from "@/src/store/auth-store";

export default function ProfileTabScreen() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (!isAuthenticated) {
    return (
      <AuthRequiredState
        title="Log in to open your profile"
        subtitle="Saved places, personal info, payment preference, and alerts will be ready here after sign in."
        redirectTo="/(tabs)/profile"
      />
    );
  }

  return <ProfileScreen />;
}
