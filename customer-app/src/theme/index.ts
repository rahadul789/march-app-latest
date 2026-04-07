export const colors = {
  shell: "#FFF7EF",
  heroBackground: "#FFE9DD",
  heroOrbPrimary: "#FFD07D",
  heroOrbSecondary: "#FF99B5",
  heroAccentText: "#9A4B17",
  ink: "#1F2430",
  muted: "#6F7285",
  surface: "#FFFFFF",
  surfaceMuted: "#FFF3E9",
  border: "#F3DDCC",
  coral: "#FF7A59",
  rose: "#FF6392",
  sky: "#5D8BFF",
  mint: "#38C7A3",
  lime: "#B6D957",
  amber: "#FFC857",
  warning: "#E78B27",
  success: "#14985B",
  shadow: "rgba(31, 36, 48, 0.12)",
};

export const spacing = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  xxl: 36,
  xxxl: 52,
};

export const radius = {
  sm: 12,
  md: 18,
  lg: 24,
  xl: 30,
  xxl: 38,
  hero: 34,
  full: 999,
};

export const typography = {
  display: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "800" as const,
  },
  title: {
    fontSize: 21,
    lineHeight: 27,
    fontWeight: "800" as const,
  },
  body: {
    fontSize: 15,
    lineHeight: 23,
    fontWeight: "500" as const,
  },
  label: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "700" as const,
  },
  small: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600" as const,
  },
  caption: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "700" as const,
  },
};

export const shadows = {
  soft: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 18,
    elevation: 4,
  },
  card: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 1,
    shadowRadius: 24,
    elevation: 7,
  },
};
