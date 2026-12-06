'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { useOnline } from '@/lib/use-hydrated'
import {
  CheckCircle2,
  CloudOff,
  Download,
  Loader2,
  WifiOff,
} from 'lucide-react'

type CacheState = 'unsupported' | 'registering' | 'ready' | 'error'

// Subset of the BeforeInstallPromptEvent surface we actually use.
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const noopSubscribe = () => () => {}
const STANDALONE_QUERY = '(display-mode: standalone)'

// Already running as an installed PWA?
function isStandalone(): boolean {
  return (
    window.matchMedia(STANDALONE_QUERY).matches ||
    // iOS Safari
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function subscribeStandalone(onChange: () => void) {
  const mq = window.matchMedia(STANDALONE_QUERY)
  mq.addEventListener('change', onChange)
  return () => mq.removeEventListener('change', onChange)
}

export default function OfflineStatus() {
  // What the active service worker reported; 'unsupported' and dev are known
  // up front and derived below rather than set in an effect.
  const [swState, setSwState] = useState<CacheState>('registering')
  const swSupported = useSyncExternalStore(
    noopSubscribe,
    () => 'serviceWorker' in navigator,
    () => true,
  )
  const cacheState: CacheState = !swSupported
    ? 'unsupported'
    : process.env.NODE_ENV !== 'production'
      ? 'ready' // no SW is registered in development
      : swState
  const online = useOnline()
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(
    null,
  )
  const [installedNow, setInstalledNow] = useState(false)
  const standalone = useSyncExternalStore(subscribeStandalone, isStandalone, () => false)
  const installed = installedNow || standalone

  // Register the service worker. In dev (next dev) we skip — service workers
  // in development mode interfere with HMR and Next.js's runtime chunks.
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    if (process.env.NODE_ENV !== 'production') return
    // Registration is handled site-wide by ServiceWorkerRegistrar; here we just
    // wait for the active worker and report readiness.
    navigator.serviceWorker.ready
      .then(() => setSwState('ready'))
      .catch(() => setSwState('error'))
  }, [])

  // Install-prompt capture (Chrome/Edge desktop + Android).
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setInstallEvent(e as InstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalledNow(true)
      setInstallEvent(null)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const onInstall = async () => {
    if (!installEvent) return
    try {
      await installEvent.prompt()
      const { outcome } = await installEvent.userChoice
      if (outcome === 'accepted') setInstalledNow(true)
      setInstallEvent(null)
    } catch {
      /* user cancelled */
    }
  }

  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      <StatusPill cacheState={cacheState} online={online} />
      {!online && (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/[0.08] px-2.5 py-1 text-[11px] font-medium text-amber-300/85">
          <WifiOff className="h-3 w-3" />
          You&apos;re offline — calculations still work
        </span>
      )}
      {installEvent && !installed && (
        <button
          type="button"
          onClick={onInstall}
          className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-accent/35 bg-accent/[0.10] px-3 py-1 text-[11px] font-semibold text-accent transition-colors hover:border-accent/55 hover:bg-accent/[0.18]"
        >
          <Download className="h-3 w-3" />
          Install for offline use
        </button>
      )}
      {installed && (
        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent/[0.06] px-2.5 py-1 text-[11px] font-medium text-accent/85">
          <CheckCircle2 className="h-3 w-3" />
          Installed
        </span>
      )}
    </div>
  )
}

function StatusPill({
  cacheState,
  online,
}: {
  cacheState: CacheState
  online: boolean
}) {
  if (cacheState === 'unsupported') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-fill px-2.5 py-1 text-[11px] text-ink-subtle">
        <CloudOff className="h-3 w-3" />
        Offline mode unsupported on this browser
      </span>
    )
  }
  if (cacheState === 'registering') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-fill px-2.5 py-1 text-[11px] text-ink-subtle">
        <Loader2 className="h-3 w-3 animate-spin" />
        Caching for offline use…
      </span>
    )
  }
  if (cacheState === 'error') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/[0.06] px-2.5 py-1 text-[11px] text-amber-300/80">
        <CloudOff className="h-3 w-3" />
        Offline caching unavailable
      </span>
    )
  }
  // ready
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent/[0.08] px-2.5 py-1 text-[11px] font-medium text-accent">
      <CheckCircle2 className="h-3 w-3" />
      {online ? 'Available offline' : 'Running offline'}
    </span>
  )
}
