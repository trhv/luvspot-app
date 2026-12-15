/**
 * LuvSpot Design Tokens — Modern Wellness & Boutique Spa Aesthetic
 */
export const COLORS = {
  // Core brand palette
  cream: '#FAF8F5', // Primary warm background
  surface: '#FFFFFF', // Elevated spa cards
  surfaceSoft: '#F3EFEA', // Subtle nested panels & inputs
  sand: '#E8E1D9', // Hairline borders & dividers
  charcoal: '#1E1E24', // Primary ink / headings
  charcoalMuted: '#5C5B63', // Secondary body text
  charcoalSubtle: '#8B8992', // Captions & metadata

  // Brand accents
  terracotta: '#C86D6D', // Primary CTA & active highlights
  terracottaDark: '#B05959', // Pressed / emphasis state
  terracottaSoft: '#F6E6E6', // Soft rose tint background
  sage: '#7A9E7E', // Confirmed / wellness accent
  sageDark: '#628466', // Deeper sage text/icon
  sageSoft: '#EAF2EB', // Soft sage badge background

  // Semantic accents
  amberSoft: '#FBF3E4',
  amberText: '#9A6B2F',
  danger: '#B84A4A',
  dangerSoft: '#FBEAEA',
  white: '#FFFFFF',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const RADII = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 24,
  pill: 9999,
} as const;

export const TYPOGRAPHY = {
  display: 30,
  title: 24,
  heading: 20,
  subheading: 17,
  body: 15,
  caption: 13,
  micro: 11,
} as const;

export const THEME = {
  colors: COLORS,
  spacing: SPACING,
  radii: RADII,
  typography: TYPOGRAPHY,
} as const;

export type ThemeColors = typeof COLORS;
