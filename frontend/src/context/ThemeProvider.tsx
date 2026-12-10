
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type ThemeColors = {
  primary: string
  primaryHover: string
  primaryLight: string
  pageBg: string
  cardBg: string
  text: string
  muted: string
  border: string
  sidebarText: string
}

export type SavedTheme = {
  id: string
  name: string
  primary: string
  colors: ThemeColors
}

type ThemeContextType = {
  colors: ThemeColors
  activeThemeId: string
  savedThemes: SavedTheme[]
  applyTheme: (theme: SavedTheme) => void
  saveCustomTheme: (name: string, hex: string) => boolean
  deleteCustomTheme: (id: string) => void
  resetTheme: () => void
}

const STORAGE_KEY = 'iso-audit-theme-settings'
const DEFAULT_THEME_ID = 'navy'

export const DEFAULT_THEME: ThemeColors = {
  primary: '#2f5bea',
  primaryHover: '#2447c4',
  primaryLight: '#e8eefe',
  pageBg: '#f4f6fa',
  cardBg: '#ffffff',
  text: '#18212f',
  muted: '#64718a',
  border: '#e3e8f0',
  sidebarText: '#c5d0e4',
}

export const DEFAULT_PRESET: SavedTheme = {
  id: DEFAULT_THEME_ID,
  name: 'Navy Blue',
  primary: DEFAULT_THEME.primary,
  colors: DEFAULT_THEME,
}

const hexToRgb = (hex: string) => {
  const value = hex.replace('#', '')

  return {
    r: parseInt(value.substring(0, 2), 16),
    g: parseInt(value.substring(2, 4), 16),
    b: parseInt(value.substring(4, 6), 16),
  }
}

const rgbToHex = (r: number, g: number, b: number) =>
  '#' +
  [r, g, b]
    .map((value) =>
      Math.round(Math.max(0, Math.min(255, value)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')

const mix = (color: string, target: string, amount: number) => {
  const a = hexToRgb(color)
  const b = hexToRgb(target)

  return rgbToHex(
    a.r + (b.r - a.r) * amount,
    a.g + (b.g - a.g) * amount,
    a.b + (b.b - a.b) * amount,
  )
}

function getContrastText(hex: string): string {
  const { r, g, b } = hexToRgb(hex)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.62 ? '#18212f' : '#ffffff'
}

export function normalizeHex(value: string): string | null {
  let hex = value.trim()

  if (!hex.startsWith('#')) {
    hex = `#${hex}`
  }

  if (/^#[0-9a-fA-F]{3}$/.test(hex)) {
    hex =
      '#' +
      hex
        .slice(1)
        .split('')
        .map((character) => character + character)
        .join('')
  }

  return /^#[0-9a-fA-F]{6}$/.test(hex)
    ? hex.toLowerCase()
    : null
}

/**
 * Generates a coordinated palette from one primary HEX colour.
 */
export function generateTheme(primaryInput: string): ThemeColors {
  const primary = normalizeHex(primaryInput)

  if (!primary) {
    return DEFAULT_THEME
  }

  const primaryHover = mix(primary, '#000000', 0.18)
  const primaryLight = mix(primary, '#ffffff', 0.90)
  const pageBg = mix(primary, '#ffffff', 0.955)
  const cardBg = '#ffffff'
  const text = '#18212f'
  const muted = '#64748b'
  const border = mix(primary, '#ffffff', 0.83)
  const sidebarText = mix(primary, '#ffffff', 0.78)

  return {
    primary,
    primaryHover,
    primaryLight,
    pageBg,
    cardBg,
    text,
    muted,
    border,
    sidebarText,
  }
}

/**
 * Apply theme colours to the application's CSS variables.
 * Keep these variable names aligned with your global CSS.
 */
function applyThemeToDOM(colors: ThemeColors) {
  const root = document.documentElement
  const mixWith = (color: string, target: string, amount: number) =>
    mix(color, target, amount)

  // The sidebar is a fixed part of the product identity. The selected
  // primary colour controls actions, links, focus states and highlights.
  const variables: Record<string, string> = {
    '--bg': colors.pageBg,
    '--surface': colors.cardBg,
    '--surface-elevated': mixWith(colors.primary, '#ffffff', 0.94),
    '--topbar-bg': 'rgba(255,255,255,0.97)',
    '--text': colors.text,
    '--text-secondary': mixWith(colors.text, '#ffffff', 0.18),
    '--muted': colors.muted,
    '--line': colors.border,
    '--line-subtle': mixWith(colors.border, '#ffffff', 0.55),

    '--accent': colors.primary,
    '--accent-hover': colors.primaryHover,
    '--accent-dark': colors.primaryHover,
    '--accent-soft': colors.primaryLight,
    '--accent-text': colors.primary,
    '--accent-border': colors.border,
    '--on-accent': getContrastText(colors.primary),

    // Legacy aliases still used by existing feature styles.
    '--card': colors.cardBg,
    '--tx': colors.text,
    '--mu': colors.muted,
    '--bd': colors.border,
    '--ac': colors.primary,
    '--acs': colors.primaryLight,

    // Fixed navigation palette.
    '--navy': '#0b1f3a',
    '--navy-strong': '#071629',
    '--navy-hover': '#17385d',
    '--navy-mid': '#244766',
    '--navy-soft': '#e8eff7',
    '--navy-soft-2': '#f1f5fa',
    '--navy-border': '#c5d4e5',
    // Legacy navy aliases used by older feature styles.
    '--navy-2': '#2447c4',
    '--navy-3': colors.primary,
    '--sidebar-active': 'rgba(94,234,212,.15)',
    '--sidebar-active-border': 'rgba(94,234,212,.28)',
    '--sidebar-active-text': '#ffffff',
    '--sidebar-hover': 'rgba(255,255,255,.07)',
    '--sidebar-muted': '#c5d0e4',
    '--sidebar-line': 'rgba(255,255,255,.15)',
    '--sidebar': '250px',
    '--sidebar-text': '#c5d0e4',
    '--teal': '#5eead4',
    '--nav-active': 'rgba(94,234,212,.15)',

    // Status colours remain semantic and do not change with the primary.
    '--green': '#067647',
    '--grn': '#067647',
    '--grns': '#e6f6ee',
    '--amber': '#b54708',
    '--amb': '#b54708',
    '--ambs': '#fff3e0',
    '--red': '#d92d20',
    '--reds': '#fdecea',
    '--blue': colors.primary,
    '--blu': colors.primary,
    '--blus': colors.primaryLight,
    '--badge-success-bg': '#e6f6ee',
    '--badge-success-text': '#067647',
    '--badge-warning-bg': '#fff3e0',
    '--badge-warning-text': '#b54708',
    '--badge-danger-bg': '#fdecea',
    '--badge-danger-text': '#d92d20',
    '--badge-info-bg': colors.primaryLight,
    '--badge-info-text': colors.primary,
    '--info-bg': colors.primaryLight,
    '--info-border': colors.border,
    '--info-text': colors.primary,
    '--diff-removed-bg': '#fdecea',
    '--diff-removed-border': '#f5c2bd',
    '--diff-removed-text': '#a52720',
    '--diff-added-bg': colors.primaryLight,
    '--diff-added-border': colors.border,
    '--diff-added-text': colors.primary,
    '--card-highlight': 'inset 0 1px 0 rgba(255,255,255,.9)',
    '--shadow-card': `0 2px 8px ${colors.primary}0b, 0 10px 26px ${colors.primary}08`,
  }

  Object.entries(variables).forEach(([key, value]) => {
    root.style.setProperty(key, value)
  })

  // Remove old dark-mode attributes so legacy selectors cannot override
  // the selected light theme.
  root.removeAttribute('data-theme')
  root.style.colorScheme = 'light'
}

type StoredSettings = {
  activeThemeId: string
  savedThemes: SavedTheme[]
}

function loadSettings(): StoredSettings {
  if (typeof window === 'undefined') {
    return {
      activeThemeId: DEFAULT_THEME_ID,
      savedThemes: [],
    }
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY)

    if (!raw) {
      return {
        activeThemeId: DEFAULT_THEME_ID,
        savedThemes: [],
      }
    }

    const parsed = JSON.parse(raw) as Partial<StoredSettings>

    return {
      activeThemeId:
        parsed.activeThemeId || DEFAULT_THEME_ID,
      savedThemes: Array.isArray(parsed.savedThemes)
        ? parsed.savedThemes
            .filter((theme) => theme && typeof theme.id === 'string' && typeof theme.name === 'string' && normalizeHex(theme.primary) !== null)
            .map((theme) => ({ ...theme, primary: normalizeHex(theme.primary)!, colors: generateTheme(theme.primary) }))
        : [],
    }
  } catch {
    return {
      activeThemeId: DEFAULT_THEME_ID,
      savedThemes: [],
    }
  }
}

const ThemeContext = createContext<ThemeContextType | undefined>(
  undefined,
)

export function ThemeProvider({
  children,
}: {
  children: ReactNode
}) {
  const [settings, setSettings] = useState<StoredSettings>(
    loadSettings,
  )

  const activeTheme = useMemo(() => {
    if (settings.activeThemeId === DEFAULT_THEME_ID) {
      return DEFAULT_PRESET
    }

    return (
      settings.savedThemes.find(
        (theme) => theme.id === settings.activeThemeId,
      ) || DEFAULT_PRESET
    )
  }, [settings])

  const colors = activeTheme.colors

  useEffect(() => {
    applyThemeToDOM(colors)

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(settings),
      )
    } catch {
      console.warn('Unable to save theme preferences.')
    }
  }, [colors, settings])

  const applyTheme = useCallback((theme: SavedTheme) => {
    setSettings((current) => ({
      ...current,
      activeThemeId: theme.id,
    }))
  }, [])

  const saveCustomTheme = useCallback(
    (name: string, hex: string): boolean => {
      const normalized = normalizeHex(hex)
      const cleanName = name.trim()

      if (!normalized || !cleanName) {
        return false
      }

      const theme: SavedTheme = {
        id: `custom-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 8)}`,
        name: cleanName,
        primary: normalized,
        colors: generateTheme(normalized),
      }

      setSettings((current) => ({
        activeThemeId: theme.id,
        savedThemes: [...current.savedThemes, theme],
      }))

      return true
    },
    [],
  )

  const deleteCustomTheme = useCallback((id: string) => {
    setSettings((current) => ({
      savedThemes: current.savedThemes.filter(
        (theme) => theme.id !== id,
      ),
      activeThemeId:
        current.activeThemeId === id
          ? DEFAULT_THEME_ID
          : current.activeThemeId,
    }))
  }, [])

  const resetTheme = useCallback(() => {
    setSettings((current) => ({
      ...current,
      activeThemeId: DEFAULT_THEME_ID,
    }))
  }, [])

  const value = useMemo(
    () => ({
      colors,
      activeThemeId: activeTheme.id,
      savedThemes: settings.savedThemes,
      applyTheme,
      saveCustomTheme,
      deleteCustomTheme,
      resetTheme,
    }),
    [
      colors,
      activeTheme.id,
      settings.savedThemes,
      applyTheme,
      saveCustomTheme,
      deleteCustomTheme,
      resetTheme,
    ],
  )

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)

  if (!context) {
    throw new Error(
      'useTheme must be used inside ThemeProvider',
    )
  }

  return context
}
