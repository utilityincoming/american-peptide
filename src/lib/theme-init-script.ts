// The root layout's pre-paint script, as one string so the layout renders it
// and the nonce CSP (src/lib/csp.ts) can allow it by hash. The hash must be of
// these exact bytes: edit the text here, never in layout.tsx, and update
// THEME_INIT_SCRIPT_HASH (src/lib/csp.test.ts fails with the new value).
//
// No-flash theme: apply the stored/OS preference before first paint, so
// light-mode users never see a dark flash. Default is dark. Also syncs the
// mobile browser-chrome color to the resolved theme, and marks visitors who
// acknowledged the research-use notice.
import { THEME_COLOR } from './theme'
import { ACK_VERSION, STORAGE_KEY } from './research-ack-keys'

export const THEME_INIT_SCRIPT = `
              (function () {
                var stored;
                try { stored = localStorage.getItem('theme'); } catch {}
                var prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
                var light = stored === 'light' || (!stored && prefersLight);
                document.documentElement.classList.toggle('light', light);
                // Create the tag outside React so hydration cannot recreate it
                // with a stale default after a stored light theme is applied.
                var meta = document.querySelector('meta[name="theme-color"]');
                if (!meta) {
                  meta = document.createElement('meta');
                  meta.name = 'theme-color';
                  document.head.appendChild(meta);
                }
                meta.content = light ? '${THEME_COLOR.light}' : '${THEME_COLOR.dark}';
                // The research-use banner is server-rendered so first-time
                // visitors see it with the first paint; hide it before paint
                // for anyone who already acknowledged (ResearchUseGate).
                try {
                  if (localStorage.getItem('${STORAGE_KEY}') === '${ACK_VERSION}')
                    document.documentElement.setAttribute('data-research-ack', '');
                } catch {}
              })();
            `

/** CSP hash source of THEME_INIT_SCRIPT; csp.test.ts recomputes it. */
export const THEME_INIT_SCRIPT_HASH = "'sha256-U8e1AmVvcyzKb3fhrETi/fNXpG+o26Xnmxj1mvKGBAk='"
