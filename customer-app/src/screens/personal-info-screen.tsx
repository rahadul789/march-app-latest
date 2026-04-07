import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  isValidBangladeshPhone,
  isValidEmail,
  normalizeBangladeshPhone,
  normalizeEmail,
} from "@/src/lib/validation";
import { useAuthStore } from "@/src/store/auth-store";
import { useProfileStore } from "@/src/store/profile-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";

export function PersonalInfoScreen() {
  const firstName = useProfileStore((state) => state.firstName);
  const lastName = useProfileStore((state) => state.lastName);
  const email = useProfileStore((state) => state.email);
  const phone = useProfileStore((state) => state.phone);
  const setPersonalInfo = useProfileStore((state) => state.setPersonalInfo);
  const authMethod = useAuthStore((state) => state.authMethod);
  const startPhoneVerification = useAuthStore(
    (state) => state.startPhoneVerification,
  );

  const [draftFirstName, setDraftFirstName] = useState(firstName);
  const [draftLastName, setDraftLastName] = useState(lastName);
  const [draftEmail, setDraftEmail] = useState(email);
  const [draftPhone, setDraftPhone] = useState(phone);
  const [error, setError] = useState("");
  const [attemptedSave, setAttemptedSave] = useState(false);

  const trimmedFirstName = draftFirstName.trim();
  const trimmedLastName = draftLastName.trim();
  const trimmedEmail = draftEmail.trim();
  const trimmedPhone = draftPhone.trim();
  const normalizedDraftEmail = normalizeEmail(trimmedEmail);
  const normalizedSavedEmail = normalizeEmail(email);
  const normalizedDraftPhone = normalizeBangladeshPhone(trimmedPhone);
  const normalizedSavedPhone = normalizeBangladeshPhone(phone);
  const phoneChanged = normalizedDraftPhone !== normalizedSavedPhone;
  const isEmailReadOnly = authMethod === "google";
  const emailChanged = !isEmailReadOnly && normalizedDraftEmail !== normalizedSavedEmail;
  const hasChanges =
    trimmedFirstName !== firstName.trim() ||
    trimmedLastName !== lastName.trim() ||
    emailChanged ||
    phoneChanged;
  const emailError =
    trimmedEmail && !isValidEmail(trimmedEmail)
      ? "Enter a valid email address."
      : "";
  const phoneError = (() => {
    if (!phoneChanged) {
      return "";
    }

    if (!trimmedPhone) {
      return "Phone number cannot be empty.";
    }

    if (!isValidBangladeshPhone(trimmedPhone)) {
      return "Use a valid Bangladesh phone number.";
    }

    return "";
  })();

  function handleSave() {
    setAttemptedSave(true);

    if (!hasChanges) {
      router.back();
      return;
    }

    if (emailError || phoneError) {
      setError(emailError || phoneError);
      return;
    }

    const nextPayload = {
      firstName: trimmedFirstName,
      lastName: trimmedLastName,
      email: normalizedDraftEmail,
      phone: normalizedDraftPhone,
    };

    if (phoneChanged) {
      setError("");
      startPhoneVerification({
        phone: nextPayload.phone,
        context: "change-phone",
        pendingProfilePayload: nextPayload,
      });
      router.push("/login-otp");
      return;
    }

    setError("");
    setPersonalInfo(nextPayload);
    router.back();
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => {
              router.back();
            }}
          >
            <Ionicons name="chevron-back" size={20} color={colors.ink} />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.title}>Personal info</Text>
            <Text style={styles.subtitle}>
              Keep your profile details ready for checkout and support.
            </Text>
          </View>
        </View>

        <View style={styles.formCard}>
          <InputField label="First name" value={draftFirstName} onChangeText={setDraftFirstName} />
          <InputField label="Last name" value={draftLastName} onChangeText={setDraftLastName} />
          <InputField
            label="Email"
            value={draftEmail}
            onChangeText={setDraftEmail}
            keyboardType="email-address"
            errorText={attemptedSave ? emailError : ""}
            autoCapitalize="none"
            editable={!isEmailReadOnly}
            helperText={
              isEmailReadOnly
                ? "This email comes from your Google sign-in."
                : undefined
            }
          />
          <InputField
            label="Phone"
            value={draftPhone}
            onChangeText={(value) => {
              setDraftPhone(value);
              if (error) {
                setError("");
              }
            }}
            keyboardType="phone-pad"
            errorText={attemptedSave ? phoneError : ""}
            autoCapitalize="none"
          />
          {phoneChanged ? (
            <View style={styles.helperCard}>
              <Ionicons name="shield-checkmark-outline" size={16} color={colors.coral} />
              <Text style={styles.helperText}>
                Changing your phone number will require OTP verification before saving.
              </Text>
            </View>
          ) : null}
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>

        <Pressable
          style={[
            styles.saveButton,
            (!hasChanges || !!emailError || !!phoneError) && styles.saveButtonDisabled,
          ]}
          onPress={handleSave}
          disabled={!hasChanges || !!emailError || !!phoneError}
        >
          <Text style={styles.saveButtonText}>
            {phoneChanged
              ? "Verify phone and save"
              : "Save changes"}
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function InputField({
  label,
  value,
  onChangeText,
  keyboardType,
  errorText,
  autoCapitalize,
  editable = true,
  helperText,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: "default" | "email-address" | "phone-pad";
  errorText?: string;
  autoCapitalize?: "none" | "words" | "sentences" | "characters";
  editable?: boolean;
  helperText?: string;
}) {
  return (
    <View style={styles.fieldBlock}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType ?? "default"}
        placeholder={label}
        placeholderTextColor={colors.muted}
        style={[
          styles.input,
          !editable && styles.inputReadonly,
          !!errorText && styles.inputError,
        ]}
        autoCapitalize={
          autoCapitalize ?? (keyboardType === "email-address" ? "none" : "words")
        }
        autoCorrect={false}
        editable={editable}
      />
      {helperText ? <Text style={styles.fieldHelperText}>{helperText}</Text> : null}
      {errorText ? <Text style={styles.fieldErrorText}>{errorText}</Text> : null}
    </View>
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
  fieldBlock: {
    gap: spacing.xs,
  },
  fieldLabel: {
    ...typography.label,
    color: colors.ink,
  },
  input: {
    minHeight: 52,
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
  inputReadonly: {
    opacity: 0.72,
  },
  fieldHelperText: {
    ...typography.caption,
    color: colors.muted,
  },
  fieldErrorText: {
    ...typography.caption,
    color: colors.coral,
  },
  saveButton: {
    marginHorizontal: spacing.lg,
    minHeight: 54,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.rose,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    ...typography.label,
    color: colors.surface,
  },
});
