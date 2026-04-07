import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useNetworkStore } from "@/src/store/network-store";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";

const initialChatMessages = [
  {
    id: "support-1",
    sender: "support" as const,
    text: "Hi there. Tell us what happened and we will guide you from here.",
    time: "10:42 AM",
  },
  {
    id: "user-1",
    sender: "user" as const,
    text: "I want help with my order status and payment details.",
    time: "10:43 AM",
  },
  {
    id: "support-2",
    sender: "support" as const,
    text: "You can share the order issue here. We can review delivery, item, or payment problems.",
    time: "10:43 AM",
  },
];

export function SupportChatScreen() {
  const networkStatus = useNetworkStore((state) => state.status);
  const isOffline = networkStatus === "offline";
  const [draftMessage, setDraftMessage] = useState("");
  const [messages, setMessages] = useState(initialChatMessages);
  const networkMessage = useMemo(() => {
    if (networkStatus === "offline") {
      return {
        title: "You're offline",
        subtitle:
          "Reconnect to send chat messages, or email support if the issue cannot wait.",
        accent: colors.coral,
        background: "#FFF2ED",
        border: "#FFD7C7",
        icon: "cloud-offline-outline" as const,
      };
    }

    if (networkStatus === "unstable") {
      return {
        title: "Connection looks weak",
        subtitle:
          "Messages may take a little longer to appear while your network settles.",
        accent: colors.warning,
        background: "#FFF6E3",
        border: "#F6DFC0",
        icon: "cellular-outline" as const,
      };
    }

    return null;
  }, [networkStatus]);

  useEffect(() => {
    if (messages[messages.length - 1]?.sender !== "user") {
      return;
    }

    const timer = setTimeout(() => {
      setMessages((current) => [
        ...current,
        {
          id: `support-${Date.now()}`,
          sender: "support" as const,
          text: "Thanks. Our support team has noted this and will guide you with the next step here.",
          time: "Now",
        },
      ]);
    }, 900);

    return () => {
      clearTimeout(timer);
    };
  }, [messages]);

  function handleSendMessage() {
    const nextMessage = draftMessage.trim();

    if (!nextMessage || isOffline) {
      return;
    }

    setMessages((current) => [
      ...current,
      {
        id: `user-${Date.now()}`,
        sender: "user",
        text: nextMessage,
        time: "Now",
      },
    ]);
    setDraftMessage("");
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={20} color={colors.ink} />
        </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.kicker}>Live chat</Text>
            <Text style={styles.title}>Talk to support</Text>
            <Text style={styles.subtitle}>
              Share your delivery, payment, or order issue in one place.
            </Text>
          </View>
        </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.chatContent}
      >
        {networkMessage ? (
          <View
            style={[
              styles.networkCard,
              {
                backgroundColor: networkMessage.background,
                borderColor: networkMessage.border,
              },
            ]}
          >
            <View
              style={[
                styles.networkIconWrap,
                { backgroundColor: `${networkMessage.accent}18` },
              ]}
            >
              <Ionicons
                name={networkMessage.icon}
                size={18}
                color={networkMessage.accent}
              />
            </View>
            <View style={styles.networkCopy}>
              <Text style={styles.networkTitle}>{networkMessage.title}</Text>
              <Text style={styles.networkSubtitle}>{networkMessage.subtitle}</Text>
            </View>
            {isOffline ? (
              <Pressable
                style={styles.networkAction}
                onPress={() => {
                  void router.push("/support");
                }}
              >
                <Text style={styles.networkActionText}>Email</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <View style={styles.statusCard}>
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>Support team is online</Text>
        </View>

        {messages.map((message) => {
          const isUser = message.sender === "user";

          return (
            <View
              key={message.id}
              style={[
                styles.messageRow,
                isUser ? styles.messageRowUser : styles.messageRowSupport,
              ]}
            >
              <View
                style={[
                  styles.messageBubble,
                  isUser ? styles.messageBubbleUser : styles.messageBubbleSupport,
                ]}
              >
                <Text
                  style={[
                    styles.messageText,
                    isUser ? styles.messageTextUser : null,
                  ]}
                >
                  {message.text}
                </Text>
                <Text
                  style={[
                    styles.messageTime,
                    isUser ? styles.messageTimeUser : null,
                  ]}
                >
                  {message.time}
                </Text>
              </View>
            </View>
          );
        })}
      </ScrollView>

      <View style={styles.composerWrap}>
        <View style={styles.composerCard}>
          <TextInput
            value={draftMessage}
            onChangeText={setDraftMessage}
            placeholder={
              isOffline ? "Reconnect to continue chatting..." : "Write your issue here..."
            }
            placeholderTextColor={colors.muted}
            style={styles.input}
            editable={!isOffline}
          />
          <Pressable
            style={[
              styles.sendButton,
              (isOffline || !draftMessage.trim()) && styles.sendButtonDisabled,
            ]}
            disabled={isOffline || !draftMessage.trim()}
            onPress={handleSendMessage}
          >
            <Ionicons name="send" size={16} color={colors.surface} />
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.shell,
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
  kicker: {
    ...typography.caption,
    color: colors.coral,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  title: {
    ...typography.display,
    color: colors.ink,
  },
  subtitle: {
    ...typography.body,
    color: colors.muted,
  },
  chatContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  networkCard: {
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  networkIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  networkCopy: {
    flex: 1,
    gap: 2,
  },
  networkTitle: {
    ...typography.label,
    color: colors.ink,
  },
  networkSubtitle: {
    ...typography.small,
    color: colors.muted,
  },
  networkAction: {
    minHeight: 36,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  networkActionText: {
    ...typography.caption,
    color: colors.ink,
  },
  statusCard: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.success,
  },
  statusText: {
    ...typography.caption,
    color: colors.ink,
  },
  messageRow: {
    flexDirection: "row",
  },
  messageRowSupport: {
    justifyContent: "flex-start",
  },
  messageRowUser: {
    justifyContent: "flex-end",
  },
  messageBubble: {
    maxWidth: "82%",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.xl,
    gap: 6,
    ...shadows.soft,
  },
  messageBubbleSupport: {
    backgroundColor: colors.surface,
  },
  messageBubbleUser: {
    backgroundColor: colors.rose,
  },
  messageText: {
    ...typography.body,
    color: colors.ink,
  },
  messageTextUser: {
    color: colors.surface,
  },
  messageTime: {
    ...typography.caption,
    color: colors.muted,
  },
  messageTimeUser: {
    color: "rgba(255,255,255,0.8)",
  },
  composerWrap: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    paddingTop: spacing.sm,
  },
  composerCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  input: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    color: colors.ink,
    ...typography.body,
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ink,
  },
  sendButtonDisabled: {
    opacity: 0.45,
  },
});
