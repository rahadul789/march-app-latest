const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_PATTERN = /^\d{4,6}$/;
const BANGLADESH_PHONE_PATTERN = /^\+8801\d{9}$/;

export function normalizeEmail(input: string) {
  return input.trim().toLowerCase();
}

export function isValidEmail(input: string) {
  if (!input.trim()) {
    return false;
  }

  return EMAIL_PATTERN.test(normalizeEmail(input));
}

export function normalizeBangladeshPhone(input: string) {
  const digits = input.replace(/\D/g, "");

  if (!digits) {
    return "";
  }

  if (digits.startsWith("880")) {
    return `+${digits}`;
  }

  if (digits.startsWith("0")) {
    return `+88${digits}`;
  }

  if (digits.startsWith("1")) {
    return `+880${digits}`;
  }

  return `+${digits}`;
}

export function isValidBangladeshPhone(input: string) {
  const normalizedPhone = normalizeBangladeshPhone(input);

  return BANGLADESH_PHONE_PATTERN.test(normalizedPhone);
}

export function normalizeOtp(input: string) {
  return input.replace(/\D/g, "").slice(0, 6);
}

export function isValidOtp(input: string) {
  return OTP_PATTERN.test(normalizeOtp(input));
}
