import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

import { colors, radius, spacing, typography } from "@/src/theme";

type SearchBarProps = {
  query: string;
  onChangeQuery: (value: string) => void;
  placeholder?: string;
  showFilterBadge?: boolean;
  showClearButton?: boolean;
  isFilterActive?: boolean;
  onFocus?: () => void;
  onBlur?: () => void;
  onSubmitEditing?: () => void;
  onClear?: () => void;
  onPressFilter?: () => void;
};

export function SearchBar({
  query,
  onChangeQuery,
  placeholder = "Search burgers, bowls, desserts...",
  showFilterBadge = true,
  showClearButton = true,
  isFilterActive = false,
  onFocus,
  onBlur,
  onSubmitEditing,
  onClear,
  onPressFilter,
}: SearchBarProps) {
  return (
    <View style={styles.container}>
      <Ionicons name="search" size={18} color={colors.muted} />
      <TextInput
        value={query}
        onChangeText={onChangeQuery}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        style={styles.input}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        clearButtonMode="while-editing"
        onFocus={onFocus}
        onBlur={onBlur}
        onSubmitEditing={onSubmitEditing}
      />
      {showClearButton && query.trim().length > 0 ? (
        <Pressable
          onPress={() => {
            if (onClear) {
              onClear();
              return;
            }

            onChangeQuery("");
          }}
          style={styles.clearButton}
        >
          <Ionicons name="close" size={16} color={colors.muted} />
        </Pressable>
      ) : null}
      {showFilterBadge ? (
        <Pressable
          onPress={onPressFilter}
          style={[
            styles.filterBadge,
            isFilterActive ? styles.filterBadgeActive : null,
          ]}
        >
          <Ionicons name="options-outline" size={18} color={colors.ink} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    height: 58,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.ink,
  },
  filterBadge: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  filterBadgeActive: {
    backgroundColor: "#FFE7F1",
  },
  clearButton: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
});
