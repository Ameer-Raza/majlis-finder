// Design direction: calm, minimal, an emerald/gold palette drawn from
// tilework and manuscript illumination rather than literal ornament —
// deliberately avoiding both the "warm cream + terracotta" and the
// "near-black + neon accent" defaults. Deep green reads as contemplative
// and Islamic-adjacent without being decorative; gold is used sparingly,
// only for live/highlight states, never as a base color.

export const lightColors = {
  background: '#FAF9F5',
  surface: '#FFFFFF',
  surfaceMuted: '#F1EFE7',
  border: '#E3E0D4',
  textPrimary: '#1B231F',
  textSecondary: '#5E685F',
  textTertiary: '#8B948B',
  accent: '#2F5D50', // deep emerald — primary actions, active tab
  accentMuted: '#E4ECE8',
  gold: '#B8912E', // reserved for "live now" / highlight only
  goldMuted: '#F3E9D0',
  danger: '#A6412F',
  success: '#3A6B4A',
};

export const darkColors = {
  background: '#12201B',
  surface: '#1A2A23',
  surfaceMuted: '#20342B',
  border: '#2C4038',
  textPrimary: '#F1EFE6',
  textSecondary: '#A9B3AA',
  textTertiary: '#748078',
  accent: '#5C9C86',
  accentMuted: '#233830',
  gold: '#D9B65C',
  goldMuted: '#33301F',
  danger: '#D97B68',
  success: '#7CB893',
};

export type ThemeColors = typeof lightColors;

// Two type families, clearly distinct roles: a warm serif for titles and
// dates (evokes manuscript/print, gives the app a calm, non-corporate
// voice), a humanist sans for everything functional (cards, buttons,
// forms) so information stays scannable at small sizes.
export const fonts = {
  display: 'Newsreader_600SemiBold', // Majlis titles, section headings, dates
  displayMedium: 'Newsreader_500Medium',
  body: 'WorkSans_400Regular',
  bodyMedium: 'WorkSans_500Medium',
  bodySemiBold: 'WorkSans_600SemiBold',
};

export const type = {
  h1: { fontSize: 28, lineHeight: 34, fontFamily: fonts.display },
  h2: { fontSize: 22, lineHeight: 28, fontFamily: fonts.display },
  h3: { fontSize: 18, lineHeight: 24, fontFamily: fonts.displayMedium },
  body: { fontSize: 15, lineHeight: 22, fontFamily: fonts.body },
  bodyMedium: { fontSize: 15, lineHeight: 22, fontFamily: fonts.bodyMedium },
  label: { fontSize: 13, lineHeight: 18, fontFamily: fonts.bodyMedium },
  caption: { fontSize: 12, lineHeight: 16, fontFamily: fonts.body },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radius = {
  sm: 6,
  md: 10, // cards — modest rounding, not the heavy SaaS-card default
  lg: 16,
  pill: 999,
};
