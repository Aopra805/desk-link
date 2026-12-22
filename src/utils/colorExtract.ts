export interface BrandPalette {
  primary: string;
  accent: string;
}

interface RGB {
  r: number;
  g: number;
  b: number;
}

function clamp(value: number, min = 0, max = 255): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function rgbToHex({ r, g, b }: RGB): string {
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((channel) => channel.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '').trim();
  const expanded =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(expanded, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function relativeLuminance({ r, g, b }: RGB): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexToRgb(hexA));
  const lumB = relativeLuminance(hexToRgb(hexB));
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getAccessibleInk(bgHex: string): string {
  const whiteContrast = contrastRatio(bgHex, '#FFFFFF');
  const darkContrast = contrastRatio(bgHex, '#0F172A');
  return whiteContrast >= darkContrast ? '#FFFFFF' : '#0F172A';
}

export function adjustBrightness(hex: string, factor: number): string {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex({
    r: r * factor,
    g: g * factor,
    b: b * factor,
  });
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function colorDistance(a: RGB, b: RGB): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function saturation({ r, g, b }: RGB): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === 0) return 0;
  return (max - min) / max;
}

/**
 * Extracts a primary and accent color pair from an uploaded logo data URL
 * using lightweight quantized bucketing on an offscreen canvas.
 */
export function extractPaletteFromImage(src: string): Promise<BrandPalette> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 96;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ primary: '#12326b', accent: '#0f62db' });
          return;
        }

        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        const buckets = new Map<
          string,
          { count: number; r: number; g: number; b: number; satSum: number }
        >();

        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 180) continue;

          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          // Skip near-white backgrounds
          if (r > 238 && g > 238 && b > 238) continue;

          const sat = saturation({ r, g, b });
          const lum = relativeLuminance({ r, g, b });

          // Skip pure black only if we have better chromatic pixels; still weight it lightly
          const qR = Math.round(r / 24) * 24;
          const qG = Math.round(g / 24) * 24;
          const qB = Math.round(b / 24) * 24;
          const key = `${qR},${qG},${qB}`;

          const weight = lum < 0.02 ? 0.35 : 1 + sat * 1.4;
          const current = buckets.get(key);
          if (current) {
            current.count += weight;
            current.r += r * weight;
            current.g += g * weight;
            current.b += b * weight;
            current.satSum += sat * weight;
          } else {
            buckets.set(key, {
              count: weight,
              r: r * weight,
              g: g * weight,
              b: b * weight,
              satSum: sat * weight,
            });
          }
        }

        const sorted = Array.from(buckets.values())
          .map((bucket) => {
            const avg: RGB = {
              r: bucket.r / bucket.count,
              g: bucket.g / bucket.count,
              b: bucket.b / bucket.count,
            };
            return {
              rgb: avg,
              count: bucket.count,
              lum: relativeLuminance(avg),
              sat: bucket.satSum / bucket.count,
            };
          })
          .sort((a, b) => b.count - a.count);

        if (sorted.length === 0) {
          resolve({ primary: '#12326b', accent: '#0f62db' });
          return;
        }

        // Prefer the darker dominant color for primary so both buttons anchor cleanly
        const topCandidates = sorted.slice(0, 6);
        const darkerCandidate = [...topCandidates].sort((a, b) => a.lum - b.lum)[0];
        const primaryRgb = darkerCandidate.rgb;

        // Pick a visually distinct accent color from the logo
        const distinct = sorted.find(
          (candidate) => colorDistance(candidate.rgb, primaryRgb) > 55 && candidate.sat > 0.12
        );
        const fallbackDistinct = sorted.find(
          (candidate) => colorDistance(candidate.rgb, primaryRgb) > 40
        );

        let accentHex = distinct
          ? rgbToHex(distinct.rgb)
          : fallbackDistinct
            ? rgbToHex(fallbackDistinct.rgb)
            : adjustBrightness(rgbToHex(primaryRgb), 1.38);

        let primaryHex = rgbToHex(primaryRgb);

        // Keep white button text legible when the extracted color is mid-light
        if (contrastRatio(primaryHex, '#FFFFFF') < 4.5 && relativeLuminance(primaryRgb) < 0.6) {
          primaryHex = adjustBrightness(primaryHex, 0.78);
        }
        if (
          contrastRatio(accentHex, '#FFFFFF') < 4.5 &&
          relativeLuminance(hexToRgb(accentHex)) < 0.6
        ) {
          accentHex = adjustBrightness(accentHex, 0.8);
        }

        resolve({ primary: primaryHex, accent: accentHex });
      } catch {
        resolve({ primary: '#12326b', accent: '#0f62db' });
      }
    };
    img.onerror = () => resolve({ primary: '#12326b', accent: '#0f62db' });
    img.src = src;
  });
}

export function deriveBrandCssVars(primary: string, accent: string): Record<string, string> {
  const primaryInk = getAccessibleInk(primary);
  const accentInk = getAccessibleInk(accent);

  const primaryHover =
    primaryInk === '#FFFFFF' ? adjustBrightness(primary, 0.82) : adjustBrightness(primary, 0.9);
  const accentHover =
    accentInk === '#FFFFFF' ? adjustBrightness(accent, 0.84) : adjustBrightness(accent, 0.9);

  return {
    '--brand-primary': primary,
    '--brand-primary-hover': primaryHover,
    '--brand-primary-ink': primaryInk,
    '--brand-accent': accent,
    '--brand-accent-hover': accentHover,
    '--brand-accent-ink': accentInk,
    '--brand-tint': hexToRgba(primary, 0.055),
    '--brand-accent-tint': hexToRgba(accent, 0.08),
  };
}
