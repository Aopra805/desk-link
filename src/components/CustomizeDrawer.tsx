import { useRef, useState, type ChangeEvent } from 'react';
import { RotateCcw, Upload, X } from 'lucide-react';
import { extractPaletteFromImage } from '../utils/colorExtract';

export interface SiteConfig {
  appName: string;
  tagline: string;
  logoUrl: string;
  primaryColor: string;
  accentColor: string;
  windowsUrl: string;
  androidUrl: string;
}

interface CustomizeDrawerProps {
  open: boolean;
  config: SiteConfig;
  defaultConfig: SiteConfig;
  focusField?: 'logo' | 'windowsUrl' | 'androidUrl' | null;
  onChange: (next: SiteConfig) => void;
  onReset: () => void;
  onClose: () => void;
}

export function CustomizeDrawer({
  open,
  config,
  defaultConfig,
  focusField,
  onChange,
  onReset,
  onClose,
}: CustomizeDrawerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [extracting, setExtracting] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  if (!open) return null;

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose a PNG, JPG, SVG, or WebP image.');
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      setUploadError('Please use a logo file smaller than 4 MB.');
      return;
    }

    setUploadError(null);
    setExtracting(true);

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        setExtracting(false);
        setUploadError('Could not read that image file.');
        return;
      }

      const palette = await extractPaletteFromImage(dataUrl);
      onChange({
        ...config,
        logoUrl: dataUrl,
        primaryColor: palette.primary,
        accentColor: palette.accent,
      });
      setExtracting(false);
    };
    reader.onerror = () => {
      setExtracting(false);
      setUploadError('Could not read that image file.');
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customize-drawer-title"
    >
      <div
        className="absolute inset-0 bg-[#0f1d36]/35 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-6 py-5">
          <div>
            <h2
              id="customize-drawer-title"
              className="font-display text-lg font-semibold text-[var(--ink)]"
            >
              Logo &amp; Download Links
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              Changes save automatically in your browser.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--canvas)] hover:text-[var(--ink)]"
            aria-label="Close settings"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          {/* Logo upload */}
          <div>
            <label className="block text-sm font-medium text-[var(--ink)]">
              Your logo
            </label>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Uploading your logo updates the top icon and pulls its main colors
              for the buttons.
            </p>

            <div className="mt-3 flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-2">
                <img
                  src={config.logoUrl}
                  alt={`${config.appName} logo preview`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain"
                />
              </div>

              <div className="flex-1">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-white px-4 py-2 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--canvas)]"
                >
                  <Upload className="h-4 w-4" />
                  <span>{extracting ? 'Reading colors...' : 'Upload logo'}</span>
                </button>
                {uploadError ? (
                  <p className="mt-1.5 text-xs text-red-700">{uploadError}</p>
                ) : null}
              </div>
            </div>
          </div>

          {/* Colors */}
          <div className="border-t border-[var(--border-hairline)] pt-5">
            <span className="block text-sm font-medium text-[var(--ink)]">
              Button colors
            </span>
            <div className="mt-3 grid grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs text-[var(--ink-muted)]">
                  Windows button
                </span>
                <div className="mt-1.5 flex items-center gap-2.5 rounded-lg border border-[var(--border-hairline)] px-3 py-2">
                  <input
                    type="color"
                    value={config.primaryColor}
                    onChange={(e) =>
                      onChange({ ...config, primaryColor: e.target.value })
                    }
                    className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                  <span className="font-mono text-xs text-[var(--ink)] uppercase">
                    {config.primaryColor}
                  </span>
                </div>
              </label>

              <label className="block">
                <span className="text-xs text-[var(--ink-muted)]">
                  Android button
                </span>
                <div className="mt-1.5 flex items-center gap-2.5 rounded-lg border border-[var(--border-hairline)] px-3 py-2">
                  <input
                    type="color"
                    value={config.accentColor}
                    onChange={(e) =>
                      onChange({ ...config, accentColor: e.target.value })
                    }
                    className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                  <span className="font-mono text-xs text-[var(--ink)] uppercase">
                    {config.accentColor}
                  </span>
                </div>
              </label>
            </div>
          </div>

          {/* Copy */}
          <div className="space-y-4 border-t border-[var(--border-hairline)] pt-5">
            <label className="block">
              <span className="text-sm font-medium text-[var(--ink)]">
                App name
              </span>
              <input
                type="text"
                value={config.appName}
                onChange={(e) =>
                  onChange({ ...config, appName: e.target.value })
                }
                placeholder="Desk Link"
                className="mt-1.5 w-full rounded-lg border border-[var(--border-hairline)] bg-white px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[#7c8aa3]"
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-[var(--ink)]">
                Short description
              </span>
              <textarea
                rows={2}
                value={config.tagline}
                onChange={(e) =>
                  onChange({ ...config, tagline: e.target.value })
                }
                placeholder="Send files, links, and copied text between your Windows PC and Android phone."
                className="mt-1.5 w-full resize-none rounded-lg border border-[var(--border-hairline)] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[var(--ink)] placeholder:text-[#7c8aa3]"
              />
            </label>
          </div>

          {/* Installer URLs */}
          <div className="space-y-4 border-t border-[var(--border-hairline)] pt-5">
            <label className="block">
              <span className="text-sm font-medium text-[var(--ink)]">
                Windows download link
              </span>
              <input
                type="text"
                autoFocus={focusField === 'windowsUrl'}
                value={config.windowsUrl}
                onChange={(e) =>
                  onChange({ ...config, windowsUrl: e.target.value })
                }
                placeholder="/downloads/DeskLink-Setup.exe"
                className="mt-1.5 w-full rounded-lg border border-[var(--border-hairline)] bg-white px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[#7c8aa3]"
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-[var(--ink)]">
                Android download link
              </span>
              <input
                type="text"
                autoFocus={focusField === 'androidUrl'}
                value={config.androidUrl}
                onChange={(e) =>
                  onChange({ ...config, androidUrl: e.target.value })
                }
                placeholder="/downloads/DeskLink.apk"
                className="mt-1.5 w-full rounded-lg border border-[var(--border-hairline)] bg-white px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[#7c8aa3]"
              />
            </label>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-hairline)] bg-[var(--canvas)] px-6 py-4">
          <button
            type="button"
            onClick={onReset}
            disabled={
              config.logoUrl === defaultConfig.logoUrl &&
              config.appName === defaultConfig.appName &&
              config.tagline === defaultConfig.tagline &&
              config.primaryColor === defaultConfig.primaryColor &&
              config.accentColor === defaultConfig.accentColor &&
              config.windowsUrl === defaultConfig.windowsUrl &&
              config.androidUrl === defaultConfig.androidUrl
            }
            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="download-btn-primary inline-flex min-h-[40px] items-center rounded-lg px-5 py-2 text-sm font-semibold"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
