export function formatCurrency(amount: number) {
  return `৳${Math.round(amount)}`;
}

export function formatDeliveryFee(amount: number) {
  if (amount <= 0) {
    return "Free delivery";
  }

  return `${formatCurrency(amount)} delivery`;
}

export function formatEta(minutes: number) {
  return `${minutes} min`;
}

export function formatRating(value: number) {
  return value.toFixed(1);
}

export function formatCompactCount(value: number) {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}k`;
  }

  return `${value}`;
}

export function formatTime12Hour(value: string) {
  const [hourText, minuteText] = value.split(":");
  const hour = Number(hourText);
  const minute = Number(minuteText);

  if (!Number.isFinite(hour) || !Number.isFinite(minute)) {
    return value;
  }

  const suffix = hour >= 12 ? "PM" : "AM";
  const normalizedHour = hour % 12 || 12;
  const normalizedMinute = `${minute}`.padStart(2, "0");

  return `${normalizedHour}:${normalizedMinute} ${suffix}`;
}

export function formatDateTimeAmPm(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}
