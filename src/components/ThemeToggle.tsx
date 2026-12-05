'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { Moon, Sun } from 'lucide-react'
import { THEME_COLOR } from '@/lib/theme'

type Theme = 'light' | 'dark'

// Reads the theme the no-flash script (in layout.tsx) already applied to <html>,
// then lets the user flip it. Choice is persisted to localStorage; absent a
// stored choice the script falls back to the OS preference.
function readTheme(): Theme {
  return document.documentElement.classList.contains('light') ? 'light' : 'dark'
}

function subscribeTheme(onChange: () => void) {
  const mo = new MutationObserver(onChange)
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  return () => mo.disconnect()
}

export default function ThemeToggle() {
  // <html>'s class list is the source of truth; the server renders the dark
  // placeholder (it can't know the stored/OS preference).
  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => 'dark' as Theme)

  useEffect(() => {
    // Enable color transitions only after first paint, so the initial load
    // doesn't animate from the wrong colors.
    document.documentElement.classList.add('theme-ready')
  }, [])

  function toggle() {
    const next: Theme = theme === 'light' ? 'dark' : 'light'
    document.documentElement.classList.toggle('light', next === 'light')
    // Keep the mobile browser-chrome color in sync with the applied theme.
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', THEME_COLOR[next])
    try {
      localStorage.setItem('theme', next)
    } catch {
      /* storage may be unavailable (private mode); the in-page toggle still works */
    }
  }

  const isLight = theme === 'light'

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
      title={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-fill text-ink/75 transition-colors hover:bg-fill-strong hover:text-ink"
    >
      {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
    </button>
  )
}
