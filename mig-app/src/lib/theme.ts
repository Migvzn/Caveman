import { useSyncExternalStore } from 'react'

export type Theme = 'dark' | 'light'

const KEY = 'mig.theme'
const OLD_KEY = 'mig.tableau.theme'
/* Couleur de fond du thème, pour la barre du navigateur. */
const BAR: Record<Theme, string> = { dark: '#1a1a1a', light: '#f0f0f0' }

const listeners = new Set<() => void>()

function read(): Theme {
  try {
    const saved = localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY)
    return saved === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

let current: Theme = read()

function apply(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR[theme])
}

apply(current)

export function setTheme(theme: Theme) {
  current = theme
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    /* stockage indisponible : le choix vaut pour cette visite */
  }
  apply(theme)
  listeners.forEach((fn) => fn())
}

function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

export function useTheme(): [Theme, (theme: Theme) => void] {
  const theme = useSyncExternalStore(subscribe, () => current)
  return [theme, setTheme]
}
