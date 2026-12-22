import { DEFAULT_CARD_THEME_CONFIG, DEFAULT_PANEL_ACCENT } from "./constants.js";

// Pure hex color utilities, contrast math, panel theme, and card theme token calculation.
function normalizeHex(hex) {
  const raw = String(hex || "").trim();
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(raw)) {
    return ("#" + raw[1] + raw[1] + raw[2] + raw[2] + raw[3] + raw[3]).toLowerCase();
  }
  return null;
}

function hexToRgba(hex, alpha) {
  const clean = normalizeHex(hex) || "#828c9c";
  const n = parseInt(clean.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return "rgba(" + r + ", " + g + ", " + b + ", " + alpha + ")";
}

function computeHexRelativeLuminance(hex) {
  const clean = normalizeHex(hex) || "#828c9c";
  const n = parseInt(clean.slice(1), 16);
  const toLinear = function (c) {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear((n >> 16) & 255) + 0.7152 * toLinear((n >> 8) & 255) + 0.0722 * toLinear(n & 255);
}

function buildThemeFromHex(hex, key) {
  const clean = normalizeHex(hex) || "#828c9c";
  return {
    key: key || "custom",
    accent: clean,
    accentFg: pickHigherContrastForeground(clean),
    accentSoft: hexToRgba(clean, 0.16),
    accentBorder: hexToRgba(clean, 0.48),
    glow: hexToRgba(clean, 0.28),
  };
}

function parseCssColorToHex(colorStr) {
  const raw = String(colorStr || "").trim();
  const m = raw.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,\/]\s*[\d.]+%?)?\s*\)$/i);
  if (m) {
    const toByteHex = function (v) {
      return ("0" + Math.round(Math.min(Math.max(Number(v) || 0, 0), 255)).toString(16)).slice(-2);
    };
    return "#" + toByteHex(m[1]) + toByteHex(m[2]) + toByteHex(m[3]);
  }
  return normalizeHex(raw);
}

function resolveHostPanelPalette(accentHex, hostBgHex) {
  const rawAccent = normalizeHex(accentHex) || DEFAULT_PANEL_ACCENT;
  const bgHex = normalizeHex(hostBgHex) || "";
  const isLightHost = Boolean(bgHex && computeHexRelativeLuminance(bgHex) > 0.45);
  const refFg = isLightHost ? "#16131a" : "#eee9f2";
  const effAccent = bgHex ? ensureAccentLegible(rawAccent, bgHex, refFg) : rawAccent;
  const effWarn = bgHex ? ensureAccentLegible("#c9862c", bgHex, refFg) : "#c9862c";
  const effDanger = bgHex ? ensureAccentLegible("#d9535f", bgHex, refFg) : "#d9535f";
  return {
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
  const la = computeHexRelativeLuminance(hexA);
  const lb = computeHexRelativeLuminance(hexB);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

function pickHigherContrastForeground(bgHex) {
  const lightFg = "#ffffff";
  const darkFg = "#16131a";
  const cLight = computeContrastRatio(bgHex, lightFg);
  const cDark = computeContrastRatio(bgHex, darkFg);
  if (Math.max(cLight, cDark) >= 4.5) return cDark > cLight ? darkFg : lightFg;
  return computeContrastRatio(bgHex, "#000000") > cLight ? "#000000" : lightFg;
}

function mixRgbToward(hexA, hexB, weightB) {
  const a = normalizeHex(hexA) || "#000000";
  const b = normalizeHex(hexB) || "#ffffff";
  const t = Math.min(Math.max(Number(weightB) || 0, 0), 1);
  const na = parseInt(a.slice(1), 16);
  const nb = parseInt(b.slice(1), 16);
  const mix = function (c1, c2) {
    return Math.min(255, Math.max(0, Math.round(c1 + (c2 - c1) * t)));
  };
  const r = mix((na >> 16) & 255, (nb >> 16) & 255);
  const g = mix((na >> 8) & 255, (nb >> 8) & 255);
  const bl = mix(na & 255, nb & 255);
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
}

function ensureAccentLegible(rawAccentHex, bgHex, fgHex) {
  const clean = normalizeHex(rawAccentHex) || DEFAULT_CARD_THEME_CONFIG.customAccentHex;
  if (computeContrastRatio(clean, bgHex) >= 4.5) return clean;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    const cand = mixRgbToward(clean, fgHex, mid);
    if (computeContrastRatio(cand, bgHex) >= 4.55) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  const res = mixRgbToward(clean, fgHex, hi);
  return computeContrastRatio(res, bgHex) >= 4.5 ? res : fgHex;
}

function resolveCardTextColors(bgHex) {
  const lightPref = "#eee9f2";
  const darkPref = "#221b28";
  const cLight = computeContrastRatio(bgHex, lightPref);
  const cDark = computeContrastRatio(bgHex, darkPref);
  let fgHex = cDark >= cLight ? darkPref : lightPref;
  let isLightBg = cDark >= cLight;
  if (Math.max(cLight, cDark) < 4.6) {
    const pureLight = "#ffffff";
    const pureDark = "#110e15";
    const cPureL = computeContrastRatio(bgHex, pureLight);
    const cPureD = computeContrastRatio(bgHex, pureDark);
    fgHex = cPureD >= cPureL ? pureDark : pureLight;
    isLightBg = cPureD >= cPureL;
    if (Math.max(cPureL, cPureD) < 4.55) {
      const cBlack = computeContrastRatio(bgHex, "#000000");
      if (cBlack >= cPureL) {
        fgHex = "#000000";
        isLightBg = true;
      } else {
        fgHex = "#ffffff";
        isLightBg = false;
      }
    }
  }
  let mutedHex = mixRgbToward(fgHex, bgHex, 0.28);
  if (computeContrastRatio(bgHex, mutedHex) < 4.5) {
    let lo = 0;
    let hi = 0.28;
    for (let i = 0; i < 12; i++) {
      const mid = (lo + hi) / 2;
      if (computeContrastRatio(bgHex, mixRgbToward(fgHex, bgHex, mid)) >= 4.55) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    mutedHex = mixRgbToward(fgHex, bgHex, lo);
  }
  return { fgHex: fgHex, mutedHex: mutedHex, isLightBg: isLightBg };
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
  const textPair = resolveCardTextColors(bgHex);
  const fgHex = textPair.fgHex;
  const mutedHex = textPair.mutedHex;
  const isLightBg = textPair.isLightBg;
  const bgCss = hexToRgba(bgHex, isLightBg ? 0.97 : 0.95);
  const surfaceCss = hexToRgba(fgHex, isLightBg ? 0.04 : 0.055);
  const borderCss = hexToRgba(fgHex, isLightBg ? 0.14 : 0.16);

  const rawAccent = cfg.syncAccent
    ? (normalizeHex(panelAccentHex) || DEFAULT_PANEL_ACCENT)
    : cfg.customAccentHex;
  const effectiveAccent = ensureAccentLegible(rawAccent, bgHex, fgHex);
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

export { buildThemeFromHex, computeContrastRatio, computeHexRelativeLuminance, ensureAccentLegible, hexToRgba, normalizeCardThemeConfig, normalizeHex, parseCssColorToHex, resolveCardThemeTokens, resolveHostPanelPalette, resolvePanelTheme };
