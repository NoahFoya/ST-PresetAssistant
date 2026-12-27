import { DEFAULT_CARD_THEME_CONFIG, DEFAULT_PANEL_ACCENT } from "./constants.js";

// Pure hex color utilities, contrast math, panel theme, and card theme token calculation.
const CSS_RGBA_RE = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,\/]\s*([\d.]+%?))?\s*\)$/i;

function normalizeHex(hex) {
  const raw = String(hex || "").trim();
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(raw)) {
    return ("#" + raw[1] + raw[1] + raw[2] + raw[2] + raw[3] + raw[3]).toLowerCase();
  }
  return null;
}

function rgbToHex(r, g, b) {
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

function hexToRgbInt(hex, fallbackHex) {
  const clean = normalizeHex(hex) || fallbackHex;
  return parseInt(clean.slice(1), 16);
}

function rgbRelativeLuminance(r, g, b) {
  const sr = r / 255;
  const sg = g / 255;
  const sb = b / 255;
  const lr = sr <= 0.03928 ? sr / 12.92 : Math.pow((sr + 0.055) / 1.055, 2.4);
  const lg = sg <= 0.03928 ? sg / 12.92 : Math.pow((sg + 0.055) / 1.055, 2.4);
  const lb = sb <= 0.03928 ? sb / 12.92 : Math.pow((sb + 0.055) / 1.055, 2.4);
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

function contrastFromLuminance(la, lb) {
  return la >= lb ? (la + 0.05) / (lb + 0.05) : (lb + 0.05) / (la + 0.05);
}

function hexToRgba(hex, alpha) {
  const n = hexToRgbInt(hex, DEFAULT_PANEL_ACCENT);
  return "rgba(" + ((n >> 16) & 255) + ", " + ((n >> 8) & 255) + ", " + (n & 255) + ", " + alpha + ")";
}

function computeHexRelativeLuminance(hex) {
  const n = hexToRgbInt(hex, DEFAULT_PANEL_ACCENT);
  return rgbRelativeLuminance((n >> 16) & 255, (n >> 8) & 255, n & 255);
}

function buildThemeFromHex(hex, key) {
  const clean = normalizeHex(hex) || DEFAULT_PANEL_ACCENT;
  return {
    key: key || "custom",
    accent: clean,
    accentFg: pickHigherContrastForeground(clean),
    accentSoft: hexToRgba(clean, 0.16),
    accentBorder: hexToRgba(clean, 0.48),
    glow: hexToRgba(clean, 0.28),
  };
}

function parseRgbaColor(colorStr) {
  const raw = String(colorStr || "").trim();
  const m = raw.match(CSS_RGBA_RE);
  if (m) {
    const r = Math.round(Math.min(Math.max(Number(m[1]) || 0, 0), 255));
    const g = Math.round(Math.min(Math.max(Number(m[2]) || 0, 0), 255));
    const b = Math.round(Math.min(Math.max(Number(m[3]) || 0, 0), 255));
    let a = 1;
    if (m[4] !== undefined) {
      a = m[4].endsWith("%") ? Number(m[4].slice(0, -1)) / 100 : Number(m[4]);
    }
    if (!isFinite(a)) a = 1;
    return { r: r, g: g, b: b, a: Math.min(Math.max(a, 0), 1) };
  }
  const hex = normalizeHex(raw);
  if (hex) {
    const n = parseInt(hex.slice(1), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: 1 };
  }
  return null;
}

function parseCssColorToHex(colorStr) {
  const rgba = parseRgbaColor(colorStr);
  return rgba ? rgbToHex(rgba.r, rgba.g, rgba.b) : null;
}

function resolveHostPanelPalette(accentHex, hostBgHex) {
  const rawAccent = normalizeHex(accentHex) || DEFAULT_PANEL_ACCENT;
  const bgHex = normalizeHex(hostBgHex) || "";
  const bgLum = bgHex ? computeHexRelativeLuminance(bgHex) : -1;
  const isLightHost = bgLum > 0.45;
  const refFg = isLightHost ? "#16131a" : "#eee9f2";
  const effAccent = bgHex ? ensureAccentLegible(rawAccent, bgHex, refFg, bgLum) : rawAccent;
  const effWarn = bgHex ? ensureAccentLegible("#c9862c", bgHex, refFg, bgLum) : "#c9862c";
  const effDanger = bgHex ? ensureAccentLegible("#d9535f", bgHex, refFg, bgLum) : "#d9535f";
  return {
    isLightHost: isLightHost,
    accent: effAccent,
    accentFg: pickHigherContrastForeground(effAccent),
    accentSoft: hexToRgba(effAccent, isLightHost ? 0.14 : 0.16),
    accentBorder: hexToRgba(effAccent, isLightHost ? 0.42 : 0.48),
    glow: hexToRgba(effAccent, isLightHost ? 0.18 : 0.28),
    warn: effWarn,
    warnFg: pickHigherContrastForeground(effWarn),
    warnSoft: hexToRgba(effWarn, isLightHost ? 0.14 : 0.16),
    warnBorder: hexToRgba(effWarn, isLightHost ? 0.48 : 0.56),
    danger: effDanger,
    dangerSoft: hexToRgba(effDanger, isLightHost ? 0.12 : 0.14),
    dangerBorder: hexToRgba(effDanger, isLightHost ? 0.48 : 0.56),
  };
}

function computeContrastRatio(hexA, hexB) {
  return contrastFromLuminance(computeHexRelativeLuminance(hexA), computeHexRelativeLuminance(hexB));
}

const LUM_WHITE = 1;
const LUM_BLACK = 0;
const LUM_DARK_FG = computeHexRelativeLuminance("#16131a");

function pickHigherContrastForeground(bgHex) {
  const bgLum = computeHexRelativeLuminance(bgHex);
  const cLight = contrastFromLuminance(bgLum, LUM_WHITE);
  const cDark = contrastFromLuminance(bgLum, LUM_DARK_FG);
  if (Math.max(cLight, cDark) >= 4.5) return cDark > cLight ? "#16131a" : "#ffffff";
  return contrastFromLuminance(bgLum, LUM_BLACK) > cLight ? "#000000" : "#ffffff";
}

function ensureAccentLegible(rawAccentHex, bgHex, fgHex, precomputedBgLum) {
  const clean = normalizeHex(rawAccentHex) || DEFAULT_CARD_THEME_CONFIG.customAccentHex;
  const bgLum = typeof precomputedBgLum === "number" ? precomputedBgLum : computeHexRelativeLuminance(bgHex);
  const na = parseInt(clean.slice(1), 16);
  const ar = (na >> 16) & 255;
  const ag = (na >> 8) & 255;
  const ab = na & 255;
  if (contrastFromLuminance(rgbRelativeLuminance(ar, ag, ab), bgLum) >= 4.5) return clean;

  const cleanFg = normalizeHex(fgHex) || "#ffffff";
  const nf = parseInt(cleanFg.slice(1), 16);
  const fr = (nf >> 16) & 255;
  const fg = (nf >> 8) & 255;
  const fb = nf & 255;

  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 10; i++) {
    const mid = (lo + hi) / 2;
    const r = Math.round(ar + (fr - ar) * mid);
    const g = Math.round(ag + (fg - ag) * mid);
    const b = Math.round(ab + (fb - ab) * mid);
    if (contrastFromLuminance(rgbRelativeLuminance(r, g, b), bgLum) >= 4.55) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  const rr = Math.round(ar + (fr - ar) * hi);
  const rg = Math.round(ag + (fg - ag) * hi);
  const rb = Math.round(ab + (fb - ab) * hi);
  return contrastFromLuminance(rgbRelativeLuminance(rr, rg, rb), bgLum) >= 4.5 ? rgbToHex(rr, rg, rb) : cleanFg;
}

const LUM_CARD_LIGHT_PREF = computeHexRelativeLuminance("#eee9f2");
const LUM_CARD_DARK_PREF = computeHexRelativeLuminance("#221b28");

function resolveCardTextColors(bgHex, precomputedBgLum) {
  const cleanBg = normalizeHex(bgHex) || DEFAULT_CARD_THEME_CONFIG.bgHex;
  const nb = parseInt(cleanBg.slice(1), 16);
  const br = (nb >> 16) & 255;
  const bg = (nb >> 8) & 255;
  const bb = nb & 255;
  const bgLum = typeof precomputedBgLum === "number" ? precomputedBgLum : rgbRelativeLuminance(br, bg, bb);

  const cLight = contrastFromLuminance(bgLum, LUM_CARD_LIGHT_PREF);
  const cDark = contrastFromLuminance(bgLum, LUM_CARD_DARK_PREF);
  let fgHex;
  let isLightBg;
  if (Math.max(cLight, cDark) >= 4.6) {
    isLightBg = cDark >= cLight;
    fgHex = isLightBg ? "#221b28" : "#eee9f2";
  } else {
    const cWhite = contrastFromLuminance(bgLum, LUM_WHITE);
    const cBlack = contrastFromLuminance(bgLum, LUM_BLACK);
    isLightBg = cBlack >= cWhite;
    fgHex = isLightBg ? "#000000" : "#ffffff";
  }

  const nf = parseInt(fgHex.slice(1), 16);
  const fr = (nf >> 16) & 255;
  const fg = (nf >> 8) & 255;
  const fb = nf & 255;

  let mr = Math.round(fr + (br - fr) * 0.28);
  let mg = Math.round(fg + (bg - fg) * 0.28);
  let mb = Math.round(fb + (bb - fb) * 0.28);
  if (contrastFromLuminance(bgLum, rgbRelativeLuminance(mr, mg, mb)) < 4.5) {
    let lo = 0;
    let hi = 0.28;
    for (let i = 0; i < 8; i++) {
      const mid = (lo + hi) / 2;
      const cr = Math.round(fr + (br - fr) * mid);
      const cg = Math.round(fg + (bg - fg) * mid);
      const cb = Math.round(fb + (bb - fb) * mid);
      if (contrastFromLuminance(bgLum, rgbRelativeLuminance(cr, cg, cb)) >= 4.55) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    mr = Math.round(fr + (br - fr) * lo);
    mg = Math.round(fg + (bg - fg) * lo);
    mb = Math.round(fb + (bb - fb) * lo);
  }
  return { fgHex: fgHex, mutedHex: rgbToHex(mr, mg, mb), isLightBg: isLightBg };
}

function normalizeCardThemeConfig(raw) {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const bgHex = normalizeHex(src.bgHex) || DEFAULT_CARD_THEME_CONFIG.bgHex;
  const syncAccent = typeof src.syncAccent === "boolean" ? src.syncAccent : DEFAULT_CARD_THEME_CONFIG.syncAccent;
  const customAccentHex = normalizeHex(src.customAccentHex) || DEFAULT_CARD_THEME_CONFIG.customAccentHex;
  return {
    bgHex: bgHex,
    syncAccent: syncAccent,
    customAccentHex: customAccentHex,
  };
}

function resolveCardThemeTokens(rawConfig, panelAccentHex) {
  const cfg = normalizeCardThemeConfig(rawConfig);
  const bgHex = cfg.bgHex;
  const bgLum = computeHexRelativeLuminance(bgHex);
  const textPair = resolveCardTextColors(bgHex, bgLum);
  const fgHex = textPair.fgHex;
  const mutedHex = textPair.mutedHex;
  const isLightBg = textPair.isLightBg;
  const bgCss = hexToRgba(bgHex, isLightBg ? 0.97 : 0.95);
  const surfaceCss = hexToRgba(fgHex, isLightBg ? 0.04 : 0.055);
  const borderCss = hexToRgba(fgHex, isLightBg ? 0.14 : 0.16);

  const rawAccent = cfg.syncAccent
    ? (normalizeHex(panelAccentHex) || DEFAULT_PANEL_ACCENT)
    : cfg.customAccentHex;
  const effectiveAccent = ensureAccentLegible(rawAccent, bgHex, fgHex, bgLum);
  const accentFg = pickHigherContrastForeground(effectiveAccent);

  return {
    config: cfg,
    effectiveBgHex: bgHex,
    effectiveAccentHex: effectiveAccent,
    tokens: {
      "--yd-card-bg": bgCss,
      "--yd-card-surface": surfaceCss,
      "--yd-card-fg": fgHex,
      "--yd-card-muted": mutedHex,
      "--yd-card-border": borderCss,
      "--yd-card-accent": effectiveAccent,
      "--yd-card-accent-fg": accentFg,
      "--yd-card-accent-soft": hexToRgba(effectiveAccent, 0.14),
    },
  };
}

function resolvePanelTheme(accentHex) {
  const clean = normalizeHex(accentHex) || DEFAULT_PANEL_ACCENT;
  return buildThemeFromHex(clean, "unified");
}

export { buildThemeFromHex, computeContrastRatio, computeHexRelativeLuminance, ensureAccentLegible, hexToRgba, normalizeCardThemeConfig, normalizeHex, parseCssColorToHex, parseRgbaColor, resolveCardThemeTokens, resolveHostPanelPalette, resolvePanelTheme };
