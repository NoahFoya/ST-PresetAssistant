import { CORE_TASK_SPECS, DEFAULT_CORE_TASK_ID, DEFAULT_CORE_TASK_SPEC, DEFAULT_EXPANDED_PRESET_CATEGORY, DEFAULT_PARAM_SETTINGS, HELP_TOPICS, ITEM_TOOLTIPS, MEMORY_MANAGED_GROUP_KEY, PARAM_PROFILES, PARAM_TOOLTIPS, PRESET_CATEGORIES, REASONING_EFFORT_OPTIONS, RENDER_MODULE_IDS, REQUIRED_SINGLE_GROUPS } from "./constants.js";
import { resolveParamProfileTooltip } from "./params.js";
import { formatRegexLabel, resolveRegexTooltip } from "./regex.js";

// Pure prompt parsing, grouping, mode coupling, core tasks, feature profiles, and help model.
function resolveItemTooltip(sec, item) {
  if (!item) return "";
  if (ITEM_TOOLTIPS[item.id]) return ITEM_TOOLTIPS[item.id];
  if (sec && sec.key === "AI人设") {
    return "用户自建的写手搭档预设，开启后以该角色设定的口吻与风格承接写作。";
  }
  return "开启或切换当前条目对应的自定义提示词规则。";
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
  return buildPresetSections(safePrompts).filter(function (sec) {
    return sec.key !== MEMORY_MANAGED_GROUP_KEY;
  }).map(function (sec) {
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
      ensureVisibleGroupDefault("游玩难度", "yd_difficulty_normal");
    } else if (targetId === "yd_core_rules_story") {
      ensureVisibleGroupDefault("剧情控制", "yd_story_control_steady");
      ensureVisibleGroupDefault("剧情阻力", "yd_story_resistance_normal");
      ensureVisibleGroupDefault("内心独白", "yd_monologue_balanced");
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
  } else if (ctx.kind === "memory") {
    title = title || "记忆管理";
    entries.push({
      name: "笔记（会话存储）",
      desc: "独立保存当前会话的笔记（待续事项与创作方向）；开启「启用笔记」后仅在「续写故事」时附带发送，支持锁定、归档恢复与最近 30 条回退。",
      active: false,
    });
    entries.push({
      name: "摘要（随回复写入 <summary>）",
      desc: "随 AI 回复写入消息末尾，记录当轮客观事件；列表仅显示未总结楼层，配合「保留正文层数」切换「仅发正文」与「仅发摘要」（设为 0 时全部有摘要楼层均仅发摘要）。",
      active: false,
    });
    entries.push({
      name: "总结（插入独立楼层 <recap>）",
      desc: "将选定区间整理为独立总结楼层并隐藏对应原楼层，生成过程不改动当前对话状态；关闭「启用总结」仅停用新增与自动总结，已有总结不变。",
      active: false,
    });
    entries.push({
      name: "自动总结间隔（仅存本机）",
      desc: "开启「启用自动总结」后，待总结楼层达到设定间隔时，在回复结束后自动总结最前一批。",
      active: false,
    });
  }

  return {
    title: title,
    overview: overview,
    entries: entries,
  };
}

function canonicalizeFeatureGroupId(groupKey, rawId) {
  const s = String(rawId || "").trim();
  if (groupKey === "主思考" && /_story$/.test(s)) {
    return s.replace(/_story$/, "");
  }
  return s;
}

function resolveActiveModeName(prompts) {
  const list = Array.isArray(prompts) ? prompts : [];
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (!p || !p.enabled) continue;
    const pid = getPromptId(p);
    if (pid === "yd_core_rules_story") return "story";
    if (pid === "yd_core_rules_roleplay") return "roleplay";
  }
  return "";
}

function normalizeFeatureSnapshot(rawSnapshot) {
  const src = rawSnapshot && typeof rawSnapshot === "object" && !Array.isArray(rawSnapshot) ? rawSnapshot : {};
  const out = {};
  Object.keys(src).forEach(function (rawKey) {
    const groupKey = String(rawKey || "").trim();
    if (!groupKey || groupKey === MEMORY_MANAGED_GROUP_KEY) return;
    if (!Array.isArray(src[rawKey])) return;
    const seen = {};
    const clean = [];
    src[rawKey].forEach(function (val) {
      const s = canonicalizeFeatureGroupId(groupKey, val);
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
    if (sec.key === MEMORY_MANAGED_GROUP_KEY) return;
    const picked = [];
    const seen = {};
    sec.items.forEach(function (item) {
      if (!item || !item.prompt || !item.prompt.enabled) return;
      const cid = canonicalizeFeatureGroupId(sec.key, item.id);
      if (!cid || seen[cid]) return;
      seen[cid] = true;
      picked.push(cid);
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
  const cleanSnap = normalizeFeatureSnapshot(snapshot);
  const snapKeys = Object.keys(cleanSnap);
  if (!snapKeys.length) return true;
  const current = captureFeatureSnapshot(prompts);
  const modeName = resolveActiveModeName(prompts);
  for (let i = 0; i < snapKeys.length; i++) {
    const k = snapKeys[i];
    if (k === MEMORY_MANAGED_GROUP_KEY) continue;
    if ((k === "代写边界" || k === "游玩难度") && modeName === "story") continue;
    if ((k === "内心独白" || k === "剧情控制" || k === "剧情阻力") && modeName === "roleplay") continue;
    const targetVals = cleanSnap[k];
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

  function resolveEffectiveItemIds(sec, wantList, modeName) {
    const out = [];
    const seen = {};
    const wantMap = {};
    wantList.forEach(function (id) { wantMap[canonicalizeFeatureGroupId(sec.key, id)] = true; });
    sec.items.forEach(function (it) {
      const cid = canonicalizeFeatureGroupId(sec.key, it.id);
      if (!wantMap[cid]) return;
      if (sec.key === "主思考") {
        const isStoryItem = /_story$/.test(it.id);
        if (modeName === "story" && !isStoryItem) return;
        if (modeName !== "story" && isStoryItem) return;
      }
      if (!seen[it.id]) {
        seen[it.id] = true;
        out.push(it.id);
      }
    });
    return out;
  }

  function applyGroup(groupKey, modeName) {
    if (groupKey === MEMORY_MANAGED_GROUP_KEY) return;
    const sec = secByKey[groupKey];
    if (!sec || !sec.items.length || !Object.prototype.hasOwnProperty.call(snapshot, groupKey)) return;
    if ((groupKey === "代写边界" || groupKey === "游玩难度") && modeName === "story") return;
    if ((groupKey === "内心独白" || groupKey === "剧情控制" || groupKey === "剧情阻力") && modeName === "roleplay") return;
    const want = snapshot[groupKey];
    if (want.length === 0) {
      if (!REQUIRED_SINGLE_GROUPS[groupKey]) {
        sec.items.forEach(function (it) { it.prompt.enabled = false; });
      }
      return;
    }
    const isSingle = sec.items.some(function (it) { return it.selectType === "single"; });
    let matchedIds = resolveEffectiveItemIds(sec, want, modeName);
    if (!matchedIds.length && sec.key === "主思考") {
      // Fallback: direct ID match if preset only has one variant
      const rawMap = {};
      want.forEach(function (id) { rawMap[id] = true; });
      matchedIds = sec.items.filter(function (it) { return Boolean(rawMap[it.id]); }).map(function (it) { return it.id; });
    }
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
  }

  // Apply mode/task groups first so bound visibility and 主思考 mode resolution match effective mode.
  applyGroup("核心规则", resolveActiveModeName(safePrompts));
  applyGroup("核心任务", resolveActiveModeName(safePrompts));
  const effMode = resolveActiveModeName(safePrompts);
  Object.keys(snapshot).forEach(function (groupKey) {
    if (groupKey === "核心规则" || groupKey === "核心任务") return;
    applyGroup(groupKey, effMode);
  });

  syncBoundVisibility(safePrompts);
  syncCoreTaskRenderModules(safePrompts);
  return prof;
}

function buildFeatureLabelMap(prompts) {
  const labelById = {};
  buildPresetSections(Array.isArray(prompts) ? prompts : []).forEach(function (sec) {
    sec.items.forEach(function (it) {
      const cleanLabel = String(it.label || "").replace(/\s*\([^)]*\)\s*$/, "").trim();
      labelById[it.id] = cleanLabel;
      const cid = canonicalizeFeatureGroupId(sec.key, it.id);
      if (cid && !labelById[cid]) labelById[cid] = cleanLabel;
    });
  });
  return labelById;
}

function formatFeatureProfileSummary(prof, prompts) {
  const snap = normalizeFeatureSnapshot(prof && prof.snapshot);
  const labelById = buildFeatureLabelMap(prompts);
  const parts = [];
  ["文风", "篇幅", "节奏"].forEach(function (gKey) {
    if (!Object.prototype.hasOwnProperty.call(snap, gKey)) return;
    const firstId = (snap[gKey] || [])[0];
    if (firstId && labelById[firstId]) parts.push(labelById[firstId]);
  });
  if (parts.length) {
    return parts.slice(0, 3).join(" · ");
  }
  const controlledGroups = Object.keys(snap).length;
  return controlledGroups > 0 ? ("已控制 " + controlledGroups + " 组") : "全部保持预设设置";
}

function buildFeatureProfileDetails(prof, prompts) {
  const hasProfile = Boolean(prof && prof.snapshot && typeof prof.snapshot === "object");
  const snap = hasProfile ? normalizeFeatureSnapshot(prof.snapshot) : {};
  const current = captureFeatureSnapshot(prompts);
  const labelById = buildFeatureLabelMap(prompts);
  const sections = buildPresetSections(Array.isArray(prompts) ? prompts : []);
  const secSet = {};
  sections.forEach(function (sec) { secSet[sec.key] = true; });
  const modeName = resolveActiveModeName(prompts);

  const orderedGroups = [];
  const seen = {};
  function pushGroup(gKey) {
    if (!gKey || gKey === MEMORY_MANAGED_GROUP_KEY || seen[gKey]) return;
    seen[gKey] = true;
    orderedGroups.push(gKey);
  }
  PRESET_CATEGORIES.forEach(function (cat) {
    cat.groups.forEach(pushGroup);
  });
  sections.forEach(function (sec) { pushGroup(sec.key); });
  if (hasProfile) {
    Object.keys(snap).forEach(pushGroup);
  }

  function idsToText(ids) {
    if (!ids.length) return "不启用";
    return ids.map(function (id) { return labelById[id] || id; }).join("、");
  }

  return orderedGroups.map(function (gKey) {
    const controlled = hasProfile && Object.prototype.hasOwnProperty.call(snap, gKey);
    const curIds = Array.isArray(current[gKey]) ? current[gKey] : [];
    const wantIds = controlled ? snap[gKey] : [];
    const hasDiff = controlled && !((gKey === "代写边界" || gKey === "游玩难度") && modeName === "story") && !((gKey === "内心独白" || gKey === "剧情控制" || gKey === "剧情阻力") && modeName === "roleplay")
      ? !sameStringSet(curIds, wantIds)
      : false;
    return {
      group: gKey,
      controlled: controlled,
      currentText: idsToText(curIds),
      schemeText: controlled ? idsToText(wantIds) : "保持预设设置",
      hasDiff: hasDiff,
      exists: Boolean(secSet[gKey] || curIds.length || controlled),
    };
  }).filter(function (row) { return row.exists; });
}

function buildFeatureEditorGroups(prompts) {
  const sections = buildPresetSections(Array.isArray(prompts) ? prompts : []);
  const secByKey = {};
  sections.forEach(function (sec) { secByKey[sec.key] = sec; });

  const orderedEntries = [];
  const seen = {};
  function pushKey(gKey, catKey, catTitle) {
    if (!gKey || gKey === MEMORY_MANAGED_GROUP_KEY || seen[gKey]) return;
    if (!secByKey[gKey] || !secByKey[gKey].items.length) return;
    seen[gKey] = true;
    orderedEntries.push({ key: gKey, catKey: catKey, catTitle: catTitle });
  }
  PRESET_CATEGORIES.forEach(function (cat) {
    cat.groups.forEach(function (gKey) { pushKey(gKey, cat.key, cat.title); });
  });
  sections.forEach(function (sec) { pushKey(sec.key, "other_groups", "其他分组"); });

  return orderedEntries.map(function (entry) {
    const gKey = entry.key;
    const sec = secByKey[gKey];
    const isSingle = sec.items.some(function (it) { return it.selectType === "single"; });
    const opts = [];
    const optSeen = {};
    sec.items.forEach(function (it) {
      const cid = canonicalizeFeatureGroupId(gKey, it.id);
      if (!cid || optSeen[cid]) return;
      optSeen[cid] = true;
      opts.push({
        id: cid,
        label: String(it.label || "").replace(/\s*\([^)]*\)\s*$/, "").trim(),
      });
    });
    const note = (gKey === "代写边界" || gKey === "游玩难度")
      ? "仅角色扮演生效"
      : ((gKey === "内心独白" || gKey === "剧情控制" || gKey === "剧情阻力")
        ? "仅故事模式生效"
        : (gKey === "主思考" ? "随模式自动匹配" : ""));
    return {
      key: gKey,
      title: sec.title || gKey,
      categoryKey: entry.catKey,
      categoryTitle: entry.catTitle,
      isSingle: isSingle,
      required: Boolean(REQUIRED_SINGLE_GROUPS[gKey]),
      note: note,
      options: opts,
    };
  });
}

function resolveFeatureProfileTooltip(prof, prompts) {
  if (!prof) return "";
  return "功能方案「" + prof.label + "」：" + formatFeatureProfileSummary(prof, prompts) + "。";
}

export { applyDynamicToggle, applyFeatureProfile, buildFeatureEditorGroups, buildFeatureProfileDetails, buildHelpPopoverModel, buildPresetSections, buildVisiblePresetSections, captureFeatureSnapshot, categorizePresetSections, createDefaultCollapsedSections, featureSnapshotMatches, formatFeatureProfileSummary, getCoreTaskSpec, getPromptId, isPromptVisible, normalizeFeatureSnapshot, parsePromptEntry, resolveActiveCoreTask, resolveFeatureProfileTooltip, resolveItemTooltip, resolvePresetSectionRule, setRenderModulesEnabled, switchCoreTask, syncBoundVisibility, syncCoreTaskRenderModules, toggleCollapsedSection };
