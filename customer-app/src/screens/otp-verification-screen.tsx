import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { isValidOtp, normalizeOtp } from "@/src/lib/validation";
import { useAuthStore } from "@/src/store/auth-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";

export function OtpVerificationScreen() {
  const pendingPhoneNumber = useAuthStore((state) => state.pendingPhoneNumber);
  const verificationContext = useAuthStore((state) => state.verificationContext);
  const completePhoneVerification = useAuthStore(
    (state) => state.completePhoneVerification,
  );
  const startPhoneVerification = useAuthStore(
    (state) => state.startPhoneVerification,
  );
  const pendingRedirect = useAuthStore((state) => state.pendingRedirect);
  const pendingProfilePayload = useAuthStore(
    (state) => state.pendingProfilePayload,
  );

  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [resendCountdown, setResendCountdown] = useState(30);
  const isOtpReady = isValidOtp(otp);

  const maskedPhone = useMemo(() => {
    if (!pendingPhoneNumber) {
      return "";
    }

    if (pendingPhoneNumber.length <= 4) {
      return pendingPhoneNumber;
    }

    return `${pendingPhoneNumber.slice(0, 6)}****${pendingPhoneNumber.slice(-2)}`;
  }, [pendingPhoneNumber]);

  useEffect(() => {
    setResendCountdown(30);
  }, [pendingPhoneNumber]);

  useEffect(() => {
    if (resendCountdown <= 0) {
      return;
    }

    const timer = setTimeout(() => {
      setResendCountdown((current) => current - 1);
    }, 1000);

    return () => {
      clearTimeout(timer);
    };
  }, [resendCountdown]);

  function handleVerifyOtp() {
    if (!isOtpReady) {
      setError("Enter the 4 to 6 digit OTP to continue.");
      return;
    }

    const result = completePhoneVerification(otp);

    if (!result.ok) {
      setError("This OTP looks incomplete. Try again.");
      return;
    }

    setError("");

    if (result.context === "change-phone") {
      router.replace("/(tabs)/profile");
      return;
    }

    router.replace(result.target ?? "/");
  }

  function handleResendOtp() {
    if (!pendingPhoneNumber || resendCountdown > 0) {
      return;
    }

    startPhoneVerification({
      phone: pendingPhoneNumber,
      context: verificationContext,
      redirect: pendingRedirect,
      pendingProfilePayload,
    });
    setResendCountdown(30);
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
            <Text style={styles.title}>Enter OTP</Text>
            <Text style={styles.subtitle}>
              {verificationContext === "change-phone"
                ? "Verify your new phone number before saving it to your profile."
                : "Verify your phone number to continue to the protected flow."}
            </Text>
          </View>
        </View>

        <View style={styles.formCard}>
          <View style={styles.otpHero}>
            <View style={styles.otpBadge}>
              <Ionicons
                name="chatbox-ellipses-outline"
                size={16}
                color={colors.coral}
              />
            </View>
            <Text style={styles.otpTitle}>
              OTP sent to {maskedPhone || "your number"}
            </Text>
            <Text style={styles.otpSubtitle}>
              Enter the verification code to continue.
            </Text>
          </View>

          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>OTP code</Text>
            <TextInput
              value={otp}
              onChangeText={(value) => {
                setOtp(normalizeOtp(value));
                if (error) {
                  setError("");
                }
              }}
              keyboardType="number-pad"
              placeholder="Enter 4-6 digit OTP"
              placeholderTextColor={colors.muted}
              style={[styles.input, !!error && styles.inputError]}
              maxLength={6}
            />
            <Text style={styles.fieldHint}>Use any 4 to 6 digits in this demo.</Text>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <View style={styles.actionRow}>
            <Pressable
              style={[
                styles.resendButton,
                resendCountdown > 0 && styles.resendButtonDisabled,
              ]}
              onPress={handleResendOtp}
              disabled={resendCountdown > 0}
            >
              <Text style={styles.resendButtonText}>
                {resendCountdown > 0
                  ? `Resend OTP in ${resendCountdown}s`
                  : "Resend OTP"}
              </Text>
            </Pressable>

            <Pressable
              style={styles.changeNumberButton}
              onPress={() => {
                router.replace(
                  verificationContext === "change-phone"
                    ? "/personal-info"
                    : "/login-phone",
                );
              }}
            >
              <Text style={styles.changeNumberButtonText}>Change number</Text>
            </Pressable>
          </View>
        </View>

        <Pressable
          style={[
            styles.primaryButton,
            !isOtpReady && styles.primaryButtonDisabled,
          ]}
          onPress={handleVerifyOtp}
          disabled={!isOtpReady}
        >
          <Text style={styles.primaryButtonText}>Verify and continue</Text>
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
  otpHero: {
    gap: spacing.xs,
  },
  otpBadge: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF1E8",
  },
  otpTitle: {
    ...typography.title,
    color: colors.ink,
  },
  otpSubtitle: {
    ...typography.body,
    color: colors.muted,
  },
  fieldBlock: {
    gap: spacing.xs,
  },
  fieldLabel: {
    ...typography.label,
    color: colors.ink,
  },
  input: {
    minHeight: 56,
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.md,
    ...typography.body,
    color: colors.ink,
    letterSpacing: 3,
  },
  inputError: {
    borderWidth: 1,
    borderColor: colors.coral,
  },
  fieldHint: {
    ...typography.caption,
    color: colors.muted,
  },
  errorText: {
    ...typography.small,
    color: colors.coral,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  resendButton: {
    minHeight: 38,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF1E8",
  },
  resendButtonDisabled: {
    opacity: 0.55,
  },
  resendButtonText: {
    ...typography.caption,
    color: colors.coral,
  },
  changeNumberButton: {
    minHeight: 38,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  changeNumberButtonText: {
    ...typography.caption,
    color: colors.ink,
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
    opacity: 0.55,
  },
  primaryButtonText: {
    ...typography.label,
    color: colors.surface,
  },
});
