// Pure prompt parsing, grouping, unified theme computation, core task state machine, and help model.
function resolveItemTooltip(sec, item) {
  if (!item) return "";
  if (ITEM_TOOLTIPS[item.id]) return ITEM_TOOLTIPS[item.id];
  if (sec && sec.key === "AI人设") {
    return "用户自建的写手搭档预设，开启后以该角色设定的口吻与风格承接写作。";
  }
  return "开启或切换当前条目对应的自定义提示词规则。";
}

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
  const lum = computeHexRelativeLuminance(clean);
  return {
    key: key || "custom",
    accent: clean,
    accentFg: lum > 0.42 ? "#1b181d" : "#ffffff",
    accentSoft: hexToRgba(clean, 0.16),
    accentBorder: hexToRgba(clean, 0.48),
    glow: hexToRgba(clean, 0.28),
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

function getPromptId(p) {
  return String((p && (p.id || p.identifier)) || "").trim();
}

function parsePromptEntry(p) {
  if (!p || p.marker) return null;
  const rawName = String((p && p.name) || "").trim();
  const match = rawName.match(/^\[([^\]]+)\]\s*(.+?)\s*\[(单选|多选)\]((?:\s*&\s*[^&\s][^&]*)*)\s*$/);
  if (!match) return null;
  const bindRaw = match[4] || "";
  const bindNames = bindRaw
    ? bindRaw.split("&").map(function (s) { return s.trim(); }).filter(Boolean)
    : [];
  return {
    group: match[1].trim(),
    label: match[2].trim(),
    selectType: match[3] === "单选" ? "single" : "multi",
    bindNames: bindNames,
  };
}

function isPromptVisible(entry, prompts) {
  const bindNames = entry && Array.isArray(entry.bindNames) ? entry.bindNames : [];
  if (!bindNames.length) return true;
  const safePrompts = Array.isArray(prompts) ? prompts : [];
  const matched = [];
  safePrompts.forEach(function (p) {
    if (!p) return;
    const pName = String(p.name || "").trim();
    const pParsed = parsePromptEntry(p);
    const hit = bindNames.some(function (t) {
      return pName === t || (pParsed && pParsed.label === t);
    });
    if (hit) matched.push(p);
  });
  if (!matched.length) return true;
  return matched.some(function (p) { return Boolean(p.enabled); });
}

function syncBoundVisibility(prompts) {
  const safePrompts = Array.isArray(prompts) ? prompts : [];
  for (let pass = 0; pass <= safePrompts.length; pass++) {
    let changed = false;
    safePrompts.forEach(function (p) {
      if (!p || !p.enabled) return;
      const parsed = parsePromptEntry(p);
      if (!parsed || !parsed.bindNames.length) return;
      if (!isPromptVisible(parsed, safePrompts)) {
        p.enabled = false;
        changed = true;
      }
    });
    if (!changed) break;
  }
}

function buildPresetSections(prompts) {
  const safePrompts = Array.isArray(prompts) ? prompts : [];
  const groupMap = {};
  const groupOrder = [];

  safePrompts.forEach(function (p) {
    const pid = getPromptId(p);
    if (!pid) return;
    const parsed = parsePromptEntry(p);
    if (!parsed) return;
    if (!groupMap[parsed.group]) {
      groupMap[parsed.group] = { key: parsed.group, title: parsed.group, items: [] };
      groupOrder.push(groupMap[parsed.group]);
    }
    groupMap[parsed.group].items.push({
      prompt: p,
      id: pid,
      label: parsed.label,
      selectType: parsed.selectType,
      bindNames: parsed.bindNames,
    });
  });

  return groupOrder;
}

function buildVisiblePresetSections(prompts) {
  const safePrompts = Array.isArray(prompts) ? prompts : [];
  return buildPresetSections(safePrompts).map(function (sec) {
    return {
      key: sec.key,
      title: sec.title,
      items: sec.items.filter(function (item) {
        return isPromptVisible(item, safePrompts);
      }),
    };
  }).filter(function (sec) {
    return sec.items.length > 0;
  });
}

function categorizePresetSections(sections) {
  const safeSections = Array.isArray(sections) ? sections : [];
  const byKey = {};
  safeSections.forEach(function (sec) {
    if (sec && sec.key) byKey[sec.key] = sec;
  });

  const used = {};
  const out = [];
  PRESET_CATEGORIES.forEach(function (cat) {
    const catSecs = [];
    cat.groups.forEach(function (gKey) {
      if (byKey[gKey] && !used[gKey]) {
        used[gKey] = true;
        catSecs.push(byKey[gKey]);
      }
    });
    if (catSecs.length > 0) {
      out.push({ key: cat.key, title: cat.title, sections: catSecs });
    }
  });

  const extraSecs = safeSections.filter(function (sec) {
    return sec && sec.key && !used[sec.key];
  });
  if (extraSecs.length > 0) {
    out.push({ key: "other_groups", title: "其他分组", sections: extraSecs });
  }
  return out;
}

function resolvePanelTheme(accentHex) {
  const clean = normalizeHex(accentHex) || DEFAULT_PANEL_ACCENT;
  return buildThemeFromHex(clean, "unified");
}

function applyDynamicToggle(prompts, sec, targetId) {
  const safePrompts = Array.isArray(prompts) ? prompts : [];
  const target = safePrompts.find(function (p) { return getPromptId(p) === targetId; });
  if (!target) return false;

  const targetMeta = parsePromptEntry(target);
  if (!targetMeta) return false;
  const nextState = !target.enabled;
  if (!nextState && targetMeta.selectType === "single" && REQUIRED_SINGLE_GROUPS[targetMeta.group]) {
    return false;
  }
  const hadCoreOnBefore = safePrompts.some(function (p) {
    if (!p || !p.enabled) return false;
    const pid = getPromptId(p);
    return pid === "yd_core_rules_roleplay" || pid === "yd_core_rules_story";
  });

  const beforeVisibleEnabled = {};
  safePrompts.forEach(function (p) {
    if (!p || !p.enabled) return;
    const meta = parsePromptEntry(p);
    if (!meta || !meta.bindNames.length) return;
    if (isPromptVisible(meta, safePrompts)) {
      beforeVisibleEnabled[meta.group + "::" + meta.label] = true;
    }
  });

  if (targetMeta.selectType === "single" && sec && Array.isArray(sec.items)) {
    const singleIds = {};
    sec.items.forEach(function (item) {
      if (item.selectType === "single") singleIds[item.id] = true;
    });
    safePrompts.forEach(function (p) {
      const pid = getPromptId(p);
      if (singleIds[pid]) {
        p.enabled = pid === targetId ? nextState : false;
      }
    });
  } else {
    target.enabled = nextState;
  }

  const becameHiddenKeys = {};
  safePrompts.forEach(function (p) {
    if (!p || !p.enabled) return;
    const meta = parsePromptEntry(p);
    if (!meta || !meta.bindNames.length) return;
    const key = meta.group + "::" + meta.label;
    if (beforeVisibleEnabled[key] && !isPromptVisible(meta, safePrompts)) {
      becameHiddenKeys[key] = true;
    }
  });

  syncBoundVisibility(safePrompts);

  safePrompts.forEach(function (p) {
    if (!p || p.enabled) return;
    const meta = parsePromptEntry(p);
    if (!meta || !meta.bindNames.length) return;
    const key = meta.group + "::" + meta.label;
    if (becameHiddenKeys[key] && isPromptVisible(meta, safePrompts)) {
      p.enabled = true;
    }
  });

  if ((targetId === "yd_core_rules_roleplay" || targetId === "yd_core_rules_story") && nextState) {
    const ensureVisibleGroupDefault = function (groupKey, fallbackId) {
      const groupVisible = safePrompts.filter(function (p) {
        const meta = parsePromptEntry(p);
        return meta && meta.group === groupKey && isPromptVisible(meta, safePrompts);
      });
      if (groupVisible.length && !groupVisible.some(function (p) { return Boolean(p.enabled); })) {
        const fallback = groupVisible.find(function (p) { return getPromptId(p) === fallbackId; }) || groupVisible[0];
        if (fallback) fallback.enabled = true;
      }
    };
    if (targetId === "yd_core_rules_roleplay") {
      ensureVisibleGroupDefault("代写边界", "yd_player_control_extend");
    }
    if (!hadCoreOnBefore) {
      ensureVisibleGroupDefault("输入处理", "yd_input_continue");
      if (targetId === "yd_core_rules_roleplay") {
        ensureVisibleGroupDefault("主思考", "yd_cot_heavy");
      } else {
        ensureVisibleGroupDefault("主思考", "yd_cot_heavy_story");
      }
    }
  }

  if (nextState && targetMeta.group === "核心任务") {
    syncCoreTaskRenderModules(safePrompts);
  }
  return nextState;
}

function isCoreTaskPrompt(p) {
  if (!p) return false;
  const meta = parsePromptEntry(p);
  if (meta) return meta.group === "核心任务";
  const pid = getPromptId(p);
  return Boolean(pid && Object.prototype.hasOwnProperty.call(CORE_TASK_SPECS, pid));
}

function getCoreTaskSpec(taskId) {
  return (taskId && Object.prototype.hasOwnProperty.call(CORE_TASK_SPECS, taskId))
    ? CORE_TASK_SPECS[taskId]
    : Object.assign({}, DEFAULT_CORE_TASK_SPEC);
}

function resolveActiveCoreTask(prompts) {
  const safePrompts = Array.isArray(prompts) ? prompts : [];
  const activePrompt = safePrompts.find(function (p) {
    return isCoreTaskPrompt(p) && Boolean(p.enabled);
  }) || null;
  if (!activePrompt) {
    return {
      id: DEFAULT_CORE_TASK_ID,
      prompt: null,
      spec: Object.assign({}, DEFAULT_CORE_TASK_SPEC),
    };
  }
  const activeId = getPromptId(activePrompt) || DEFAULT_CORE_TASK_ID;
  return {
    id: activeId,
    prompt: activePrompt,
    spec: Object.assign({}, getCoreTaskSpec(activeId)),
  };
}

function setRenderModulesEnabled(prompts, enabled) {
  const safePrompts = Array.isArray(prompts) ? prompts : [];
  const targetState = Boolean(enabled);
  let changed = false;
  safePrompts.forEach(function (p) {
    const pid = getPromptId(p);
    if (RENDER_MODULE_IDS.indexOf(pid) !== -1 && Boolean(p.enabled) !== targetState) {
      p.enabled = targetState;
      changed = true;
    }
  });
  return changed;
}

function syncCoreTaskRenderModules(prompts) {
  const active = resolveActiveCoreTask(prompts);
  return setRenderModulesEnabled(prompts, active.spec.enableRenders);
}

function switchCoreTask(prompts, targetTaskId) {
  const safePrompts = Array.isArray(prompts) ? prompts : [];
  const targetId = targetTaskId || DEFAULT_CORE_TASK_ID;
  const taskItems = safePrompts.filter(isCoreTaskPrompt);
  const hasTarget = taskItems.some(function (p) { return getPromptId(p) === targetId; });
  if (!hasTarget) return false;
  let taskChanged = false;
  taskItems.forEach(function (p) {
    const shouldEnable = getPromptId(p) === targetId;
    if (Boolean(p.enabled) !== shouldEnable) {
      p.enabled = shouldEnable;
      taskChanged = true;
    }
  });
  const renderChanged = syncCoreTaskRenderModules(safePrompts);
  return taskChanged || renderChanged;
}

function resolvePresetSectionRule(sec) {
  if (!sec) return { key: "multi", label: "多选" };
  if (REQUIRED_SINGLE_GROUPS[sec.key]) {
    return { key: "required", label: "单选·必选" };
  }
  const hasSingle = Array.isArray(sec.items) && sec.items.some(function (it) { return it && it.selectType === "single"; });
  if (hasSingle) {
    return { key: "single", label: "单选·可关" };
  }
  return { key: "multi", label: "多选" };
}

function createDefaultCollapsedSections() {
  const out = {};
  PRESET_CATEGORIES.forEach(function (cat) {
    if (cat && cat.key && cat.key !== DEFAULT_EXPANDED_PRESET_CATEGORY) {
      out["cat:" + cat.key] = true;
    }
  });
  return out;
}

function toggleCollapsedSection(collapsedMap, sectionKey) {
  const next = Object.assign({}, collapsedMap && typeof collapsedMap === "object" ? collapsedMap : {});
  if (!sectionKey) return next;
  next[sectionKey] = !Boolean(next[sectionKey]);
  return next;
}

function summarizeCategorySelections(cat) {
  const secs = (cat && Array.isArray(cat.sections)) ? cat.sections : [];
  const byKey = {};
  secs.forEach(function (s) {
    if (s && s.key) byKey[s.key] = s;
  });
  function getActiveItems(secKey) {
    const s = byKey[secKey];
    if (!s || !Array.isArray(s.items)) return [];
    return s.items.filter(function (it) { return it && it.prompt && it.prompt.enabled; });
  }
  function cleanShortLabel(lbl) {
    return String(lbl || "").replace(/\s*\([^)]*\)\s*$/, "").trim();
  }

  if (cat && cat.key === "core_settings") {
    const personaActive = getActiveItems("AI人设")[0];
    const ruleActive = getActiveItems("核心规则")[0];
    const taskActive = getActiveItems("核心任务")[0];
    const taskSpec = taskActive ? getCoreTaskSpec(taskActive.id) : DEFAULT_CORE_TASK_SPEC;
    const personaStr = personaActive
      ? (String(personaActive.label || "").split(/[：:]/)[0].trim() || personaActive.label)
      : "默认助手";
    const ruleStr = ruleActive ? ruleActive.label : "未选规则";
    if (taskSpec.summaryText) {
      return { text: personaStr + " · " + ruleStr + " · " + taskSpec.summaryText, warn: Boolean(taskSpec.warn) };
    }
    return { text: personaStr + " · " + ruleStr, warn: false };
  }

  if (cat && cat.key === "narrative") {
    const parts = [];
    ["文风", "篇幅", "视角", "节奏"].forEach(function (gKey) {
      if (parts.length >= 2 && gKey === "视角") return;
      if (parts.length >= 3) return;
      const first = getActiveItems(gKey)[0];
      if (first) parts.push(cleanShortLabel(first.label));
    });
    const multiCount = ["描写增强", "NSFW增强"].reduce(function (sum, gKey) {
      return sum + getActiveItems(gKey).length;
    }, 0);
    if (multiCount > 0) parts.push("+" + multiCount + "增强");
    if (!parts.length) {
      const anyOn = secs.some(function (s) { return getActiveItems(s.key).length > 0; });
      return { text: anyOn ? "已自选" : "未开启", warn: false };
    }
    return { text: parts.join(" · "), warn: false };
  }

  if (cat && cat.key === "additional") {
    const activeNames = [];
    secs.forEach(function (s) {
      getActiveItems(s.key).forEach(function (it) {
        activeNames.push(it.label);
      });
    });
    if (!activeNames.length) return { text: "未开启", warn: false };
    if (activeNames.length <= 2) return { text: activeNames.join(" · "), warn: false };
    return { text: "已开 " + activeNames.length + " 项", warn: false };
  }

  if (cat && cat.key === "execution") {
    const parts = [];
    ["输入处理", "代写边界", "主思考"].forEach(function (gKey) {
      const first = getActiveItems(gKey)[0];
      if (first) parts.push(first.label);
    });
    const preCount = getActiveItems("前置思考").length;
    if (preCount > 0) parts.push("+" + preCount + "前置");
    if (!parts.length) {
      const anyOn = secs.some(function (s) { return getActiveItems(s.key).length > 0; });
      return { text: anyOn ? "已自选" : "已关闭", warn: false };
    }
    return { text: parts.join(" · "), warn: false };
  }

  const totalOn = secs.reduce(function (sum, s) { return sum + getActiveItems(s.key).length; }, 0);
  return { text: totalOn > 0 ? ("已开 " + totalOn + " 项") : "未开启", warn: false };
}

function buildHelpPopoverModel(topicKey, context) {
  const overview = (topicKey && HELP_TOPICS[topicKey]) ? HELP_TOPICS[topicKey] : [];
  const ctx = context || {};
  let title = ctx.title || "";
  const entries = [];

  if (ctx.kind === "preset" && ctx.sec) {
    title = title || ctx.sec.title || "";
    (ctx.sec.items || []).forEach(function (item) {
      entries.push({
        name: item.label,
        desc: resolveItemTooltip(ctx.sec, item),
        active: Boolean(item.prompt && item.prompt.enabled),
      });
    });
  } else if (ctx.kind === "feature_profiles") {
    title = title || "功能方案";
    const list = Array.isArray(ctx.profiles)
      ? ctx.profiles
      : (ctx.store && Array.isArray(ctx.store.profiles) ? ctx.store.profiles : []);
    list.forEach(function (prof) {
      entries.push({
        name: prof.label,
        desc: resolveFeatureProfileTooltip(prof, ctx.prompts),
        active: Boolean(ctx.activeProfile && ctx.activeProfile.id === prof.id),
      });
    });
  } else if (ctx.kind === "profiles") {
    title = title || "参数方案";
    const list = Array.isArray(ctx.profiles)
      ? ctx.profiles
      : (ctx.store && Array.isArray(ctx.store.profiles) ? ctx.store.profiles : PARAM_PROFILES);
    list.forEach(function (prof) {
      entries.push({
        name: prof.label,
        desc: resolveParamProfileTooltip(prof),
        active: Boolean(ctx.activeProfile && ctx.activeProfile.id === prof.id),
      });
    });
  } else if (ctx.kind === "budget") {
    title = title || "推理参数";
    const cur = ctx.cur || DEFAULT_PARAM_SETTINGS;
    const effortHints = {
      min: "（最低）",
      auto: "（自动）",
      low: "（低）",
      medium: "（中）",
      high: "（高）",
      max: "（最高）",
    };
    const effortList = cur.reasoning_effort === "min"
      ? [{ value: "min", label: "min" }].concat(REASONING_EFFORT_OPTIONS)
      : REASONING_EFFORT_OPTIONS;
    effortList.forEach(function (opt) {
      entries.push({
        name: "思考深度：" + opt.label + (effortHints[opt.value] || ""),
        desc: PARAM_TOOLTIPS.effort[opt.value] || "",
        active: cur.reasoning_effort === opt.value,
      });
    });
    entries.push({
      name: "最大回复长度（tokens）",
      desc: PARAM_TOOLTIPS.inputs.max_completion_tokens,
      active: false,
    });
    entries.push({
      name: "最大上下文长度（tokens）",
      desc: PARAM_TOOLTIPS.inputs.max_context,
      active: false,
    });
    entries.push({
      name: "返回思考内容",
      desc: PARAM_TOOLTIPS.switches.request_thoughts,
      active: Boolean(cur.request_thoughts),
    });
    entries.push({
      name: "流式输出",
      desc: PARAM_TOOLTIPS.switches.should_stream,
      active: Boolean(cur.should_stream),
    });
  } else if (ctx.kind === "sampling") {
    title = title || "核心采样";
    [
      { key: "temperature", label: "温度 (Temperature)" },
      { key: "top_p", label: "Top-P" },
    ].forEach(function (f) {
      entries.push({
        name: f.label,
        desc: PARAM_TOOLTIPS.inputs[f.key] || "",
        active: false,
      });
    });
  } else if (ctx.kind === "advanced") {
    title = title || "高级采样与惩罚";
    [
      { key: "top_k", label: "Top-K" },
      { key: "min_p", label: "Min-P" },
      { key: "top_a", label: "Top-A" },
      { key: "frequency_penalty", label: "频率惩罚" },
      { key: "presence_penalty", label: "存在惩罚" },
      { key: "repetition_penalty", label: "重复惩罚" },
    ].forEach(function (f) {
      entries.push({
        name: f.label,
        desc: PARAM_TOOLTIPS.inputs[f.key] || "",
        active: false,
      });
    });
  } else if (ctx.kind === "regex" && ctx.group) {
    title = title || ctx.group.title || "";
    (ctx.group.items || []).forEach(function (rx) {
      entries.push({
        name: formatRegexLabel(rx.name),
        desc: resolveRegexTooltip(rx),
        active: Boolean(rx.enabled),
      });
    });
  } else if (ctx.kind === "banned") {
    title = title || "禁词清洗";
    const wordCount = typeof ctx.wordCount === "number" ? ctx.wordCount : DEFAULT_BANNED_WORDS.length;
    entries.push({
      name: "禁词清洗词表（" + wordCount + " / " + MAX_BANNED_WORDS + " 条）",
      desc: "支持增删词条或恢复默认 " + DEFAULT_BANNED_WORDS.length + " 条，变更自动编译写入「清理历史正文高频套话禁词」正则。",
      active: wordCount > 0,
    });
    entries.push({
      name: "发前替换范围与自动跳过",
      desc: "发送前从历史 AI 正文叙述中剔除命中禁词表的词条，跳过引号对白、代码块与标签块。",
      active: true,
    });
  } else if (ctx.kind === "memory") {
    title = title || "楼层记忆总览";
    entries.push({
      name: "剧情笔记 <notes>",
      desc: "记录影响后续走向的主线、关系、伏笔、线索、约定、状态等跨轮要点，支持按需自定义分类，并在「记忆」页逐条编辑、删除或归档。",
      active: false,
    });
    entries.push({
      name: "摘要小结 <summary>",
      desc: "每轮结尾按信息量记录 1–4 句客观事件与时空变化，在远层压缩区开启分层清洗时用于替代旧正文。",
      active: false,
    });
    entries.push({
      name: "全文总结 <recap>",
      desc: "手动触发生成的长篇回顾档案，汇总主线进展、人物状态、未解伏笔与当前眼前局面。",
      active: false,
    });
    entries.push({
      name: "仅看未归档与增删改",
      desc: "点击条目的归档开关或右上角新增，可直接把变动保存进对应聊天楼层。",
      active: false,
    });
  }

  return {
    title: title,
    overview: overview,
    entries: entries,
  };
}

function isFeatureManagedGroup(groupKey) {
  const key = String(groupKey || "").trim();
  if (!key) return false;
  return FEATURE_PROFILE_EXCLUDED_GROUPS.indexOf(key) === -1;
}

function extractThinkTierKey(promptId) {
  const pid = String(promptId || "").trim();
  if (!pid) return "";
  if (pid.indexOf("yd_cot_") === 0) {
    return pid.slice("yd_cot_".length).replace(/_story$/, "");
  }
  return pid;
}

function resolveActiveCoreRuleMode(prompts) {
  const safePrompts = Array.isArray(prompts) ? prompts : [];
  for (let i = 0; i < safePrompts.length; i++) {
    const p = safePrompts[i];
    if (!p || !p.enabled) continue;
    const pid = getPromptId(p);
    if (pid === "yd_core_rules_roleplay") return "角色扮演";
    if (pid === "yd_core_rules_story") return "故事模式";
    const meta = parsePromptEntry(p);
    if (meta && meta.group === "核心规则") return meta.label;
  }
  return "";
}

function normalizeFeatureSnapshot(rawSnapshot) {
  const src = rawSnapshot && typeof rawSnapshot === "object" && !Array.isArray(rawSnapshot) ? rawSnapshot : {};
  const out = {};
  Object.keys(src).forEach(function (groupKey) {
    if (!isFeatureManagedGroup(groupKey)) return;
    const rawList = Array.isArray(src[groupKey]) ? src[groupKey] : [];
    const seen = {};
    const clean = [];
    rawList.forEach(function (val) {
      const s = String(val || "").trim();
      if (!s || seen[s]) return;
      seen[s] = true;
      clean.push(s);
    });
    out[groupKey] = clean;
  });
  return out;
}

function captureFeatureSnapshot(prompts) {
  const safePrompts = Array.isArray(prompts) ? prompts : [];
  const sections = buildPresetSections(safePrompts);
  const out = {};
  sections.forEach(function (sec) {
    if (!isFeatureManagedGroup(sec.key)) return;
    const picked = [];
    const seen = {};
    sec.items.forEach(function (item) {
      if (!item || !item.prompt || !item.prompt.enabled) return;
      const val = sec.key === FEATURE_TIER_GROUP ? extractThinkTierKey(item.id) : item.id;
      if (!val || seen[val]) return;
      seen[val] = true;
      picked.push(val);
    });
    out[sec.key] = picked;
  });
  return out;
}

function sameStringSet(aList, bList) {
  const a = Array.isArray(aList) ? aList : [];
  const b = Array.isArray(bList) ? bList : [];
  if (a.length !== b.length) return false;
  const mapA = {};
  for (let i = 0; i < a.length; i++) mapA[a[i]] = true;
  for (let j = 0; j < b.length; j++) {
    if (!mapA[b[j]]) return false;
  }
  return true;
}

function featureSnapshotMatches(snapshot, prompts) {
  if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) return false;
  const keys = Object.keys(snapshot).filter(isFeatureManagedGroup);
  if (!keys.length) return false;
  const current = captureFeatureSnapshot(prompts);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const targetVals = Array.isArray(snapshot[k]) ? snapshot[k] : [];
    const curVals = Array.isArray(current[k]) ? current[k] : [];
    if (!sameStringSet(targetVals, curVals)) return false;
  }
  return true;
}

function applyFeatureProfile(prompts, profileOrId, profileList) {
  const safePrompts = Array.isArray(prompts) ? prompts : [];
  let prof = null;
  if (profileOrId && typeof profileOrId === "object") {
    prof = profileOrId;
  } else if (typeof profileOrId === "string" && Array.isArray(profileList)) {
    prof = profileList.find(function (p) { return p && p.id === profileOrId; }) || null;
  }
  if (!prof || !prof.snapshot || typeof prof.snapshot !== "object") return null;

  const snapshot = normalizeFeatureSnapshot(prof.snapshot);
  const sections = buildPresetSections(safePrompts);
  const secByKey = {};
  sections.forEach(function (sec) {
    secByKey[sec.key] = sec;
  });
  const activeModeLabel = resolveActiveCoreRuleMode(safePrompts);

  Object.keys(snapshot).forEach(function (groupKey) {
    if (!isFeatureManagedGroup(groupKey)) return;
    const sec = secByKey[groupKey];
    if (!sec || !sec.items.length) return;
    const want = snapshot[groupKey];

    if (groupKey === FEATURE_TIER_GROUP) {
      if (!activeModeLabel) return;
      const modeCandidates = sec.items.filter(function (it) {
        return !it.bindNames.length || it.bindNames.indexOf(activeModeLabel) !== -1;
      });
      if (!modeCandidates.length) return;
      if (want.length === 0) {
        sec.items.forEach(function (it) { it.prompt.enabled = false; });
        return;
      }
      const matched = [];
      want.forEach(function (tierKey) {
        const hit = modeCandidates.find(function (it) {
          return extractThinkTierKey(it.id) === tierKey || it.id === tierKey;
        });
        if (hit && matched.indexOf(hit.id) === -1) matched.push(hit.id);
      });
      if (!matched.length) return;
      const enableId = matched[0];
      sec.items.forEach(function (it) {
        it.prompt.enabled = it.id === enableId;
      });
      return;
    }

    if (want.length === 0) {
      if (!REQUIRED_SINGLE_GROUPS[groupKey]) {
        sec.items.forEach(function (it) { it.prompt.enabled = false; });
      }
      return;
    }

    const isSingle = sec.items.some(function (it) { return it.selectType === "single"; });
    const wantMap = {};
    want.forEach(function (id) { wantMap[id] = true; });
    const matchedIds = sec.items.filter(function (it) { return Boolean(wantMap[it.id]); }).map(function (it) { return it.id; });
    if (!matchedIds.length) return;

    const enableSet = {};
    if (isSingle) {
      enableSet[matchedIds[0]] = true;
    } else {
      matchedIds.forEach(function (id) { enableSet[id] = true; });
    }
    sec.items.forEach(function (it) {
      it.prompt.enabled = Boolean(enableSet[it.id]);
    });
  });

  syncBoundVisibility(safePrompts);
  return prof;
}

function formatFeatureProfileSummary(prof, prompts) {
  const snap = (prof && prof.snapshot && typeof prof.snapshot === "object") ? prof.snapshot : {};
  const labelById = {};
  const labelByTier = {};
  buildPresetSections(Array.isArray(prompts) ? prompts : []).forEach(function (sec) {
    sec.items.forEach(function (it) {
      labelById[it.id] = String(it.label || "").replace(/\s*\([^)]*\)\s*$/, "").trim();
      if (sec.key === FEATURE_TIER_GROUP) {
        const tier = extractThinkTierKey(it.id);
        if (tier && !labelByTier[tier]) labelByTier[tier] = labelById[it.id];
      }
    });
  });

  const parts = [];
  const personaId = (snap["AI人设"] || [])[0];
  if (personaId) {
    const rawPersona = labelById[personaId] || personaId;
    parts.push(rawPersona.split(/[：:]/)[0].trim() || rawPersona);
  }
  ["文风", "篇幅", "节奏"].forEach(function (gKey) {
    const firstId = (snap[gKey] || [])[0];
    if (firstId && labelById[firstId]) parts.push(labelById[firstId]);
  });
  const tierKey = (snap[FEATURE_TIER_GROUP] || [])[0];
  if (tierKey && parts.length < 3) {
    parts.push(labelByTier[tierKey] || tierKey);
  }
  const extraCount = Object.keys(snap).reduce(function (sum, gKey) {
    if (gKey === "AI人设" || gKey === "文风" || gKey === "篇幅" || gKey === "节奏" || gKey === FEATURE_TIER_GROUP) return sum;
    return sum + (Array.isArray(snap[gKey]) ? snap[gKey].length : 0);
  }, 0);
  if (parts.length) {
    return extraCount > 0 ? (parts.slice(0, 3).join(" · ") + " +" + extraCount) : parts.slice(0, 3).join(" · ");
  }
  const totalEnabled = Object.keys(snap).reduce(function (sum, k) {
    return sum + (Array.isArray(snap[k]) ? snap[k].length : 0);
  }, 0);
  return totalEnabled > 0 ? ("已启 " + totalEnabled + " 项") : "空白风味方案";
}

function resolveFeatureProfileTooltip(prof, prompts) {
  if (!prof) return "";
  return "自定义功能方案「" + prof.label + "」：" + formatFeatureProfileSummary(prof, prompts) + "。";
}
