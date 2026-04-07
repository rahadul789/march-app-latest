import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { ScrollView, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { FeedbackStateCard } from "@/src/components/ui/feedback-state-card";
import { useOrderStore } from "@/src/store/order-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";
import { formatCurrency, formatDateTimeAmPm } from "@/src/lib/format";

export function OrderReceiptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const order = useOrderStore((state) => state.orders.find((item) => item.id === id));

  if (!order) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <View style={styles.emptyState}>
          <FeedbackStateCard
            icon="document-text-outline"
            title="Receipt not found"
            subtitle="This receipt is no longer available. Go back to the order details and try again."
            primaryActionLabel="Go back"
            onPrimaryAction={() => {
              router.back();
            }}
            tone="neutral"
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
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
            <Text style={styles.title}>Receipt</Text>
            <Text style={styles.subtitle}>
              Order #{order.id.replace("order-", "").slice(0, 8).toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={styles.receiptCard}>
          <View style={styles.receiptTopRow}>
            <View>
              <Text style={styles.receiptLabel}>Restaurant</Text>
              <Text style={styles.receiptValue}>{order.restaurantName}</Text>
            </View>
            <View>
              <Text style={styles.receiptLabel}>Placed</Text>
              <Text style={styles.receiptValue}>{formatDateTimeAmPm(order.placedAt)}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.receiptLine}>
            <Text style={styles.receiptLineLabel}>Payment</Text>
            <Text style={styles.receiptLineValue}>
              {order.paymentMethod === "bkash" ? "bKash" : "Cash on delivery"}
            </Text>
          </View>
          <View style={styles.receiptLine}>
            <Text style={styles.receiptLineLabel}>Deliver to</Text>
            <Text style={styles.receiptLineValue}>{order.address.label}</Text>
          </View>
          <View style={styles.receiptLine}>
            <Text style={styles.receiptLineLabel}>Address</Text>
            <Text style={styles.receiptLineValue}>{order.address.addressLine}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.itemList}>
            {order.items.map((item) => (
              <View key={item.id} style={styles.receiptLine}>
                <Text style={styles.receiptLineLabel}>
                  {item.quantity}x {item.name}
                </Text>
                <Text style={styles.receiptLineValue}>
                  {formatCurrency(item.unitPrice * item.quantity)}
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.divider} />

          <View style={styles.receiptLine}>
            <Text style={styles.receiptLineLabel}>Subtotal</Text>
            <Text style={styles.receiptLineValue}>{formatCurrency(order.pricing.subtotal)}</Text>
          </View>
          <View style={styles.receiptLine}>
            <Text style={styles.receiptLineLabel}>Delivery fee</Text>
            <Text style={styles.receiptLineValue}>{formatCurrency(order.pricing.deliveryFee)}</Text>
          </View>
          <View style={styles.receiptLine}>
            <Text style={styles.receiptLineLabel}>Rider tip</Text>
            <Text style={styles.receiptLineValue}>
              {formatCurrency(order.deliveryPreferences?.riderTip ?? 0)}
            </Text>
          </View>
          <View style={styles.receiptLine}>
            <Text style={styles.receiptLineLabel}>Discount</Text>
            <Text style={styles.receiptLineValue}>
              - {formatCurrency(order.pricing.discount)}
            </Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.receiptLine}>
            <Text style={styles.totalLabel}>Total paid</Text>
            <Text style={styles.totalValue}>{formatCurrency(order.pricing.total)}</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.shell },
  content: { paddingBottom: spacing.xxxl, gap: spacing.lg },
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
  headerCopy: { flex: 1, gap: 2 },
  title: { ...typography.display, color: colors.ink },
  subtitle: { ...typography.body, color: colors.muted },
  receiptCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    gap: spacing.sm,
    ...shadows.card,
  },
  receiptTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  receiptLabel: { ...typography.caption, color: colors.coral },
  receiptValue: { ...typography.label, color: colors.ink, maxWidth: 180 },
  receiptLine: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  receiptLineLabel: { ...typography.body, color: colors.muted, flex: 1 },
  receiptLineValue: { ...typography.body, color: colors.ink, textAlign: "right", maxWidth: 160 },
  itemList: { gap: spacing.sm },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 2 },
  totalLabel: { ...typography.label, color: colors.ink },
  totalValue: { ...typography.label, color: colors.ink },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
});
