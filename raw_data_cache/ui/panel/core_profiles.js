// Generic scheme profile collection CRUD shared by model param profiles and feature preset profiles.
function generateSchemeProfileId(prefix) {
  const rand = Math.random().toString(36).slice(2, 7);
  return (prefix || "prof_") + Date.now().toString(36) + "_" + rand;
}

function createProfileOps(spec) {
  const noun = spec.noun || "方案";
  const idPrefix = spec.idPrefix || "prof_";
  const dataKey = spec.dataKey || "settings";
  const normalizeData = spec.normalizeData;
  const buildExtraFields = spec.buildExtraFields || null;

  function buildRecord(id, label, rawData) {
    const cleanData = normalizeData(rawData);
    const rec = {
      id: id,
      label: label,
    };
    rec[dataKey] = cleanData;
    if (buildExtraFields) {
      const extra = buildExtraFields(cleanData);
      if (extra && typeof extra === "object") {
        Object.keys(extra).forEach(function (k) {
          rec[k] = extra[k];
        });
      }
    }
    return rec;
  }

  function normalizeRecord(raw) {
    if (!raw || typeof raw !== "object") return null;
    const label = String(raw.label || "").trim().slice(0, MAX_PARAM_PROFILE_NAME_LEN);
    const id = String(raw.id || "").trim();
    if (!label || !id) return null;
    return buildRecord(id, label, raw[dataKey]);
  }

  function normalizeList(list) {
    if (!Array.isArray(list)) return [];
    const seenIds = {};
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const norm = normalizeRecord(list[i]);
      if (!norm || seenIds[norm.id]) continue;
      seenIds[norm.id] = true;
      out.push(norm);
      if (out.length >= MAX_PARAM_PROFILES) break;
    }
    return out;
  }

  function create(profileList, rawLabel, rawData) {
    const list = normalizeList(profileList);
    const label = String(rawLabel || "").trim();
    if (!label) return { ok: false, error: "方案名称不能为空", profiles: list };
    if (label.length > MAX_PARAM_PROFILE_NAME_LEN) {
      return { ok: false, error: "方案名称最多 " + MAX_PARAM_PROFILE_NAME_LEN + " 个字符", profiles: list };
    }
    if (list.length >= MAX_PARAM_PROFILES) {
      return { ok: false, error: noun + "最多支持 " + MAX_PARAM_PROFILES + " 个", profiles: list };
    }
    const duplicate = list.some(function (p) {
      return p.label.toLowerCase() === label.toLowerCase();
    });
    if (duplicate) {
      return { ok: false, error: "已存在同名方案「" + label + "」", profiles: list };
    }
    const profile = buildRecord(generateSchemeProfileId(idPrefix), label, rawData);
    return { ok: true, profile: profile, profiles: list.concat([profile]) };
  }

  function update(profileList, profileId, patch) {
    const list = normalizeList(profileList);
    const idx = list.findIndex(function (p) { return p.id === profileId; });
    if (idx === -1) return { ok: false, error: "未找到目标" + noun, profiles: list };
    const pObj = patch && typeof patch === "object" ? patch : {};
    let nextLabel = list[idx].label;
    if ("label" in pObj) {
      const trimmed = String(pObj.label || "").trim();
      if (!trimmed) return { ok: false, error: "方案名称不能为空", profiles: list };
      if (trimmed.length > MAX_PARAM_PROFILE_NAME_LEN) {
        return { ok: false, error: "方案名称最多 " + MAX_PARAM_PROFILE_NAME_LEN + " 个字符", profiles: list };
      }
      const conflict = list.some(function (p) {
        return p.id !== profileId && p.label.toLowerCase() === trimmed.toLowerCase();
      });
      if (conflict) {
        return { ok: false, error: "已存在同名方案「" + trimmed + "」", profiles: list };
      }
      nextLabel = trimmed;
    }
    const nextData = dataKey in pObj ? pObj[dataKey] : list[idx][dataKey];
    const updated = buildRecord(list[idx].id, nextLabel, nextData);
    const nextList = list.slice();
    nextList[idx] = updated;
    return { ok: true, profile: updated, profiles: nextList };
  }

  function remove(profileList, profileId) {
    const list = normalizeList(profileList);
    const next = list.filter(function (p) { return p.id !== profileId; });
    return { ok: next.length !== list.length, profiles: next };
  }

  return {
    noun: noun,
    dataKey: dataKey,
    normalizeRecord: normalizeRecord,
    normalizeList: normalizeList,
    create: create,
    update: update,
    remove: remove,
  };
}

const PARAM_PROFILE_OPS = createProfileOps({
  noun: "参数方案",
  idPrefix: "prof_",
  dataKey: "settings",
  normalizeData: function (raw) { return extractProfileSettings(raw); },
  buildExtraFields: function (settings) { return { badge: settings.reasoning_effort }; },
});

const FEATURE_PROFILE_OPS = createProfileOps({
  noun: "功能方案",
  idPrefix: "feat_",
  dataKey: "snapshot",
  normalizeData: function (raw) { return normalizeFeatureSnapshot(raw); },
});

function getDefaultGlobalProfilesState() {
  return {
    params: { list: getDefaultParamProfiles(), activeId: "" },
    features: { list: [], activeId: "" },
  };
}

function normalizeGlobalProfilesState(raw) {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const pRaw = src.params && typeof src.params === "object" && !Array.isArray(src.params) ? src.params : {};
  const fRaw = src.features && typeof src.features === "object" && !Array.isArray(src.features) ? src.features : {};

  const hasParamsList = Array.isArray(pRaw.list);
  const pList = hasParamsList ? PARAM_PROFILE_OPS.normalizeList(pRaw.list) : getDefaultParamProfiles();
  const pActiveRaw = typeof pRaw.activeId === "string" ? pRaw.activeId : "";
  const pActive = pList.some(function (p) { return p.id === pActiveRaw; }) ? pActiveRaw : "";

  const fList = Array.isArray(fRaw.list) ? FEATURE_PROFILE_OPS.normalizeList(fRaw.list) : [];
  const fActiveRaw = typeof fRaw.activeId === "string" ? fRaw.activeId : "";
  const fActive = fList.some(function (p) { return p.id === fActiveRaw; }) ? fActiveRaw : "";

  return {
    params: { list: pList, activeId: pActive },
    features: { list: fList, activeId: fActive },
  };
}

function resolveDomainSelectionState(domainList, activeId, matchFn) {
  const list = Array.isArray(domainList) ? domainList : [];
  if (!activeId) {
    return { activeProfile: null, isActive: false, isDirty: false };
  }
  const hit = list.find(function (p) { return p && p.id === activeId; }) || null;
  if (!hit) {
    return { activeProfile: null, isActive: false, isDirty: false };
  }
  const matched = typeof matchFn === "function" ? Boolean(matchFn(hit)) : true;
  return {
    activeProfile: hit,
    isActive: true,
    isDirty: !matched,
  };
}
