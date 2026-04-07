import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  isValidBangladeshPhone,
  normalizeBangladeshPhone,
} from "@/src/lib/validation";
import { useAuthStore } from "@/src/store/auth-store";
import { useProfileStore } from "@/src/store/profile-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";

export function PhoneAuthScreen() {
  const profilePhone = useProfileStore((state) => state.phone);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const phoneVerified = useAuthStore((state) => state.phoneVerified);
  const authMethod = useAuthStore((state) => state.authMethod);
  const pendingRedirect = useAuthStore((state) => state.pendingRedirect);
  const startPhoneVerification = useAuthStore(
    (state) => state.startPhoneVerification,
  );

  const [phone, setPhone] = useState(profilePhone || "+880");
  const [error, setError] = useState("");
  const normalizedPhone = normalizeBangladeshPhone(phone);
  const isPhoneValid = isValidBangladeshPhone(phone);

  function handleSendOtp() {
    if (!isPhoneValid) {
      setError("Enter a valid phone number to receive the OTP.");
      return;
    }

    setError("");
    startPhoneVerification({
      phone: normalizedPhone,
      context: isAuthenticated ? "add-phone" : "sign-in",
      redirect: pendingRedirect,
    });
    router.push("/login-otp");
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={20} color={colors.ink} />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.title}>
              {isAuthenticated && !phoneVerified
                ? "Add your phone number"
                : "Phone verification"}
            </Text>
            <Text style={styles.subtitle}>
              {isAuthenticated && !phoneVerified
                ? "A verified phone number is required before you can place the order."
                : "Enter your phone number. We will send an OTP before continuing."}
            </Text>
          </View>
        </View>

        <View style={styles.formCard}>
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>Phone number</Text>
            <TextInput
              value={phone}
              onChangeText={(value) => {
                setPhone(value);
                if (error) {
                  setError("");
                }
              }}
              keyboardType="phone-pad"
              placeholder="+880 1XXXXXXXXX"
              placeholderTextColor={colors.muted}
              style={[styles.input, !!error && styles.inputError]}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={17}
            />
            {phone.trim() ? (
              <Text
                style={[
                  styles.fieldHint,
                  !isPhoneValid && styles.fieldHintError,
                ]}
              >
                {!isPhoneValid
                  ? "Use a valid Bangladesh number like +8801XXXXXXXXX."
                  : `OTP will be sent to ${normalizedPhone}.`}
              </Text>
            ) : null}
          </View>

          {authMethod === "google" && !phoneVerified ? (
            <View style={styles.helperCard}>
              <Ionicons name="shield-checkmark-outline" size={16} color={colors.coral} />
              <Text style={styles.helperText}>
                Add a verified phone number before checkout.
              </Text>
            </View>
          ) : null}

          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>

        <Pressable
          style={[
            styles.primaryButton,
            !isPhoneValid && styles.primaryButtonDisabled,
          ]}
          onPress={handleSendOtp}
          disabled={!isPhoneValid}
        >
          <Text style={styles.primaryButtonText}>Send OTP</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.shell,
  },
  content: {
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    flexDirection: "row",
    gap: spacing.md,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  headerCopy: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...typography.display,
    color: colors.ink,
  },
  subtitle: {
    ...typography.body,
    color: colors.muted,
  },
  formCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    gap: spacing.md,
    ...shadows.card,
  },
  fieldBlock: {
    gap: spacing.xs,
  },
  fieldLabel: {
    ...typography.label,
    color: colors.ink,
  },
  input: {
    minHeight: 54,
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.md,
    ...typography.body,
    color: colors.ink,
  },
  inputError: {
    borderWidth: 1,
    borderColor: colors.coral,
  },
  fieldHint: {
    ...typography.caption,
    color: colors.muted,
  },
  fieldHintError: {
    color: colors.coral,
  },
  helperCard: {
    padding: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: "#FFF1E8",
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs,
  },
  helperText: {
    ...typography.small,
    color: colors.ink,
    flex: 1,
  },
  errorText: {
    ...typography.small,
    color: colors.coral,
  },
  primaryButton: {
    marginHorizontal: spacing.lg,
    minHeight: 54,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.rose,
  },
  primaryButtonDisabled: {
    opacity: 0.5,
  },
  primaryButtonText: {
    ...typography.label,
    color: colors.surface,
  },
});
