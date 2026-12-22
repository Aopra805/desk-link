/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { Check, Download, ExternalLink } from 'lucide-react';
import {
  CustomizeDrawer,
  type SiteConfig,
} from './components/CustomizeDrawer';
import {
  AndroidMark,
  FallbackLogoMark,
  WindowsMark,
} from './components/PlatformIcons';
import { deriveBrandCssVars } from './utils/colorExtract';

const STORAGE_KEY = 'desk_link_download_site_config_v2';

const DEFAULT_CONFIG: SiteConfig = {
  appName: 'Desk Link',
  tagline:
    'Send files, links, and copied text between your Windows PC and Android phone on your local Wi-Fi.',
  logoUrl: '/src/assets/images/relay_app_logo_1797952204944.jpg',
  primaryColor: '#12326b',
  accentColor: '#0f62db',
  windowsUrl: '/downloads/DeskLink-Setup.exe',
  androidUrl: '/downloads/DeskLink.apk',
};

const WINDOWS_STEPS = [
  'Open the downloaded setup file from your Downloads folder.',
  'If Windows SmartScreen appears, click More info, then Run anyway.',
  'Follow the setup prompts and launch the app from the Start menu.',
];

const ANDROID_STEPS = [
  'Tap the downloaded APK file from your notifications or Downloads folder.',
  'When prompted, allow installs from your browser or file manager.',
  'Tap Install, then open the app from your home screen.',
];

function getSafeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function getFileLabel(safeUrl: string | null, fallbackName: string): string {
  if (!safeUrl) return fallbackName;
  try {
    const url = new URL(safeUrl, window.location.origin);
    const segments = url.pathname.split('/').filter(Boolean);
    const last = segments[segments.length - 1];
    if (last && last.includes('.')) {
      return decodeURIComponent(last);
    }
    return url.hostname;
  } catch {
    return fallbackName;
  }
}

function loadSavedConfig(): SiteConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<SiteConfig>;
    return {
      appName:
        typeof parsed.appName === 'string' && parsed.appName.trim()
          ? parsed.appName
          : DEFAULT_CONFIG.appName,
      tagline:
        typeof parsed.tagline === 'string'
          ? parsed.tagline
          : DEFAULT_CONFIG.tagline,
      logoUrl:
        typeof parsed.logoUrl === 'string' && parsed.logoUrl.trim()
          ? parsed.logoUrl
          : DEFAULT_CONFIG.logoUrl,
      primaryColor:
        typeof parsed.primaryColor === 'string' &&
        /^#[0-9a-fA-F]{6}$/.test(parsed.primaryColor)
          ? parsed.primaryColor
          : DEFAULT_CONFIG.primaryColor,
      accentColor:
        typeof parsed.accentColor === 'string' &&
        /^#[0-9a-fA-F]{6}$/.test(parsed.accentColor)
          ? parsed.accentColor
          : DEFAULT_CONFIG.accentColor,
      windowsUrl:
        typeof parsed.windowsUrl === 'string' && parsed.windowsUrl.trim()
          ? parsed.windowsUrl
          : DEFAULT_CONFIG.windowsUrl,
      androidUrl:
        typeof parsed.androidUrl === 'string' && parsed.androidUrl.trim()
          ? parsed.androidUrl
          : DEFAULT_CONFIG.androidUrl,
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export default function App() {
  const [config, setConfig] = useState<SiteConfig>(loadSavedConfig);
  const [logoFailed, setLogoFailed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [focusField, setFocusField] = useState<
    'logo' | 'windowsUrl' | 'androidUrl' | null
  >(null);
  const [notice, setNotice] = useState<{
    platform: 'Windows PC' | 'Android';
    type: 'missing' | 'started';
    field: 'windowsUrl' | 'androidUrl';
  } | null>(null);

  const safeWindowsUrl = useMemo(
    () => getSafeHttpUrl(config.windowsUrl),
    [config.windowsUrl]
  );
  const safeAndroidUrl = useMemo(
    () => getSafeHttpUrl(config.androidUrl),
    [config.androidUrl]
  );

  const displayName = config.appName.trim() || DEFAULT_CONFIG.appName;
  const windowsFileLabel = getFileLabel(
    safeWindowsUrl,
    `${displayName.replace(/\s+/g, '')}-Setup.exe`
  );
  const androidFileLabel = getFileLabel(
    safeAndroidUrl,
    `${displayName.replace(/\s+/g, '')}.apk`
  );

  // Sync logo-derived color variables to the document root
  useEffect(() => {
    const vars = deriveBrandCssVars(config.primaryColor, config.accentColor);
    const root = document.documentElement;
    for (const [key, value] of Object.entries(vars)) {
      root.style.setProperty(key, value);
    }
  }, [config.primaryColor, config.accentColor]);

  // Persist user customizations locally
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors if a very large logo is uploaded
    }
  }, [config]);

  // Reset image error state when logo source changes
  useEffect(() => {
    setLogoFailed(false);
  }, [config.logoUrl]);

  // Keep page title aligned with customized app name
  useEffect(() => {
    document.title = displayName;
  }, [displayName]);

  const openDrawer = (field: 'logo' | 'windowsUrl' | 'androidUrl' | null) => {
    setFocusField(field);
    setDrawerOpen(true);
  };

  const handleReset = () => {
    setConfig(DEFAULT_CONFIG);
    setNotice(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--canvas)] text-[var(--ink)]">
      {/* Subtle two-tone logo color rule across the top edge */}
      <div className="flex h-1 w-full" aria-hidden="true">
        <div className="h-full w-1/2 bg-[var(--brand-primary)]" />
        <div className="h-full w-1/2 bg-[var(--brand-accent)]" />
      </div>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-5 py-12 sm:px-8 sm:py-16 lg:py-20">
        {/* Top brand mark & short description */}
        <header className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-white p-2 shadow-[0_6px_24px_rgba(15,29,54,0.06)] sm:h-24 sm:w-24">
            {!logoFailed && config.logoUrl ? (
              <img
                src={config.logoUrl}
                alt={`${displayName} logo`}
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="h-full w-full object-contain"
              />
            ) : (
              <FallbackLogoMark className="h-12 w-12" />
            )}
          </div>

          <h1 className="font-display mt-6 text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[1.08] font-bold tracking-tight text-balance text-[var(--ink)]">
            {displayName}
          </h1>

          <p className="mt-3.5 max-w-xl text-base leading-relaxed text-balance text-[var(--ink-muted)] sm:text-lg">
            {config.tagline.trim() || DEFAULT_CONFIG.tagline}
          </p>
        </header>

        {/* Two primary download panels */}
        <section
          aria-label="Download options"
          className="mt-12 grid grid-cols-1 items-stretch gap-6 md:mt-14 md:grid-cols-2"
        >
          {/* Windows PC */}
          <article className="flex flex-col rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-7 sm:p-9">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--ink)]">
                  Windows PC
                </h2>
                <p className="mt-1 text-sm text-[var(--ink-muted)]">
                  <span>Windows 10 or 11</span>
                  <span aria-hidden="true" className="mx-2 text-[var(--border-hairline)]">
                    ·
                  </span>
                  <span>64-bit installer</span>
                </p>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-tint)] text-[var(--brand-primary)]">
                <WindowsMark className="h-5 w-5" />
              </div>
            </div>

            {safeWindowsUrl ? (
              <a
                href={safeWindowsUrl}
                download={windowsFileLabel}
                rel="noopener noreferrer"
                onClick={() =>
                  setNotice({
                    platform: 'Windows PC',
                    type: 'started',
                    field: 'windowsUrl',
                  })
                }
                className="download-btn-primary mt-7 inline-flex min-h-[64px] w-full items-center justify-center gap-2.5 rounded-xl px-4 py-4 text-[15px] font-semibold whitespace-nowrap sm:gap-3 sm:px-6 sm:text-base"
              >
                <Download className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Download {displayName} for Windows</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setNotice({
                    platform: 'Windows PC',
                    type: 'missing',
                    field: 'windowsUrl',
                  })
                }
                className="download-btn-primary mt-7 inline-flex min-h-[64px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl px-4 py-4 text-[15px] font-semibold whitespace-nowrap sm:gap-3 sm:px-6 sm:text-base"
              >
                <Download className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Download {displayName} for Windows</span>
              </button>
            )}

            <p className="mt-3 text-center text-xs text-[var(--ink-muted)]">
              <span className="truncate">{windowsFileLabel}</span>
            </p>

            <div className="mt-7 flex-1 border-t border-[var(--border-hairline)] pt-6">
              <h3 className="text-sm font-semibold text-[var(--ink)]">
                How to install
              </h3>
              <ol className="mt-3.5 space-y-3 text-sm leading-relaxed text-[var(--ink-muted)]">
                {WINDOWS_STEPS.map((step, index) => (
                  <li key={step} className="flex items-baseline gap-3">
                    <span className="font-display shrink-0 text-sm font-semibold tabular-nums text-[var(--brand-primary)]">
                      {index + 1}.
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </article>

          {/* Android */}
          <article className="flex flex-col rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-7 sm:p-9">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--ink)]">
                  Android
                </h2>
                <p className="mt-1 text-sm text-[var(--ink-muted)]">
                  <span>Android 9 or later</span>
                  <span aria-hidden="true" className="mx-2 text-[var(--border-hairline)]">
                    ·
                  </span>
                  <span>Direct APK</span>
                </p>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-accent-tint)] text-[var(--brand-accent)]">
                <AndroidMark className="h-6 w-6" />
              </div>
            </div>

            {safeAndroidUrl ? (
              <a
                href={safeAndroidUrl}
                download={androidFileLabel}
                rel="noopener noreferrer"
                onClick={() =>
                  setNotice({
                    platform: 'Android',
                    type: 'started',
                    field: 'androidUrl',
                  })
                }
                className="download-btn-accent mt-7 inline-flex min-h-[64px] w-full items-center justify-center gap-2.5 rounded-xl px-4 py-4 text-[15px] font-semibold whitespace-nowrap sm:gap-3 sm:px-6 sm:text-base"
              >
                <Download className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Download {displayName} for Android</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setNotice({
                    platform: 'Android',
                    type: 'missing',
                    field: 'androidUrl',
                  })
                }
                className="download-btn-accent mt-7 inline-flex min-h-[64px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl px-4 py-4 text-[15px] font-semibold whitespace-nowrap sm:gap-3 sm:px-6 sm:text-base"
              >
                <Download className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Download {displayName} for Android</span>
              </button>
            )}

            <p className="mt-3 text-center text-xs text-[var(--ink-muted)]">
              <span className="truncate">{androidFileLabel}</span>
            </p>

            <div className="mt-7 flex-1 border-t border-[var(--border-hairline)] pt-6">
              <h3 className="text-sm font-semibold text-[var(--ink)]">
                How to install
              </h3>
              <ol className="mt-3.5 space-y-3 text-sm leading-relaxed text-[var(--ink-muted)]">
                {ANDROID_STEPS.map((step, index) => (
                  <li key={step} className="flex items-baseline gap-3">
                    <span className="font-display shrink-0 text-sm font-semibold tabular-nums text-[var(--brand-accent)]">
                      {index + 1}.
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </article>
        </section>

        {/* Contextual inline feedback when clicking either download button */}
        {notice ? (
          <div
            role="status"
            aria-live="polite"
            className="mt-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-white px-5 py-4 text-sm sm:flex-row sm:items-center"
          >
            {notice.type === 'started' ? (
              <div className="flex items-center gap-2.5 text-[var(--ink)]">
                <Check
                  className="h-4 w-4 shrink-0 text-[var(--brand-accent)]"
                  aria-hidden="true"
                />
                <span>
                  Your <strong>{notice.platform}</strong> download has started.
                  Follow the steps above once the file finishes.
                </span>
              </div>
            ) : (
              <>
                <span className="text-[var(--ink-muted)]">
                  No installer link is connected for{' '}
                  <strong className="font-semibold text-[var(--ink)]">
                    {notice.platform}
                  </strong>{' '}
                  yet. Paste your direct download URL to activate this button.
                </span>
                <button
                  type="button"
                  onClick={() => openDrawer(notice.field)}
                  className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 font-semibold text-[var(--brand-accent)] underline-offset-4 hover:underline whitespace-nowrap"
                >
                  <span>Add link</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        ) : null}
      </main>

      {/* Quiet minimal footer */}
      <footer className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-center gap-x-3 gap-y-2 border-t border-[var(--border-hairline)] px-5 py-7 text-xs text-[var(--ink-muted)] sm:px-8">
        <span>© {new Date().getFullYear()} {displayName}</span>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => openDrawer('logo')}
          className="cursor-pointer font-medium text-[var(--ink-muted)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:underline whitespace-nowrap"
        >
          Replace logo &amp; links
        </button>
      </footer>

      <CustomizeDrawer
        open={drawerOpen}
        config={config}
        defaultConfig={DEFAULT_CONFIG}
        focusField={focusField}
        onChange={setConfig}
        onReset={handleReset}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}
