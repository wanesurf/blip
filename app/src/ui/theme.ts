/**
 * Blip's look. The page is white; text is dark ink; blue marks what you can press, and the story at the
 * top of News sits on it. The robot's own green is Blip's colour: practice money sits on it. Results are
 * tinted green or red, real money amber. "Glass" is the dark screen on the robot's face: what the AI makes
 * (its read of a story, the strategy it drew) is shown on it, lit with the robots' own lights.
 */

/** The page. */
export const BG = '#FFFFFF'
/** Cards, rows and other filled surfaces. */
export const SURFACE = '#F3F4F6'
/** A surface pressed or sitting on a card. */
export const SURFACE_2 = '#E7E9ED'
/** Hairlines between rows. */
export const LINE = '#E9EAEE'

/** Main text. */
export const INK = '#14161B'
/** Secondary text: dark enough to read on white and on a card. */
export const MUTED = '#676D78'

/** What you can press: primary buttons, the active tab, links. White text reads on it. */
export const BLUE = '#1F6FEB'
/** A pale blue wash for selected chips and "on" states. */
export const BLUE_SOFT = '#E7F0FE'

/** On blue: the warm accent (as on the store banner), and text quieter than white. */
export const YELLOW = '#FFD15C'
export const ON_BLUE_MUTED = 'rgba(255,255,255,0.74)'

/** The robot's own green, Blip's colour: practice money and what is Blip's own. Dark text reads on it. */
export const LIME = '#D4E096'
export const LIME_SOFT = '#F0F5D6'
export const LIME_INK = '#46540F'

/** Gains and good news, dark enough to read on white. */
export const GREEN = '#178A3E'
export const GREEN_SOFT = '#E3F5E9'
/** Losses and bad news. */
export const RED = '#D63B41'
export const RED_SOFT = '#FDECEC'
/** Caution, such as real money. */
export const AMBER = '#A86A00'
export const AMBER_SOFT = '#FDF3DF'

/** The robot's screen, and what sits on it. */
export const GLASS = '#14161B'
export const GLASS_2 = '#20232B'
export const GLASS_LINE = '#343843'
export const ON_GLASS = '#F3F4F6'
export const ON_GLASS_MUTED = '#A3A9B4'

/** The robots' lights, for use on glass: News is amber, Chart is blue, Bull green, Bear red, Crowd violet. */
export const LIGHT = {
  amber: '#FFBE3D',
  blue: '#5AA2FF',
  green: '#55D94C',
  red: '#FF6A62',
  violet: '#B79BFF',
} as const

/**
 * Tints for a coin with no logo: a soft circle and a letter that reads on it. None is the green or red of a
 * gain or a loss, or the amber of real money.
 */
export const TINTS = [
  { soft: BLUE_SOFT, ink: BLUE },
  { soft: LIME_SOFT, ink: LIME_INK },
  { soft: '#EEE8FF', ink: '#6441D2' },
  { soft: '#DDF3F0', ink: '#0F6F68' },
  { soft: '#FCE7F1', ink: '#AD2268' },
] as const

/** Headlines, numbers and buttons are set in Bricolage Grotesque; reading text stays in the phone's own face. */
export const FONT = {
  semi: 'BricolageGrotesque_600SemiBold',
  bold: 'BricolageGrotesque_700Bold',
  heavy: 'BricolageGrotesque_800ExtraBold',
} as const

/** Corner radii. */
export const R = { card: 22, pill: 999, chip: 12 } as const
