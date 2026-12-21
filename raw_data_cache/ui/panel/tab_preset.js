// Preset tab controller: category grouping, quick task switches, mutex & dynamic prompt chips.
function createPresetTab(ctx) {
  const { hd, state, head, body, presetSearchSlot } = ctx;

  const { ICON_SPECS, createSvgIcon, syncChildSequence, createSearchFilterBar, createSearchEmptyState, closeHelpPopover, showToast, buildHelpHead } = ctx.ui;

  const { switchBackToContinue, mutatePreset } = ctx;

  let presetView = null;
  let presetSearchQuery = "";
  let latestPrompts = [];

  function renderPresetTab(prompts) {
    latestPrompts = Array.isArray(prompts) ? prompts : [];
    const sections = buildVisiblePresetSections(latestPrompts);
    if (!ENABLE_PRESET_SEARCH) {
      presetSearchQuery = "";
      if (presetView && presetView.searchBar && presetView.searchBar.el && presetView.searchBar.el.parentNode) {
        presetView.searchBar.el.remove();
      }
      if (!presetView) {
        presetView = { cats: {}, emptySec: null, searchBar: null, searchEmptyEl: null };
      }
    } else {
      if (!presetView || !presetView.searchBar) {
        const searchBar = createSearchFilterBar({
          scope: "preset",
          placeholder: "搜索功能名称或说明…",
          ariaLabel: "筛选功能列表",
          initialValue: presetSearchQuery,
          onChange: function (val) {
            presetSearchQuery = val;
            renderPresetTab(latestPrompts);
          },
        });
        presetView = { cats: {}, emptySec: null, searchBar: searchBar, searchEmptyEl: null };
      }
      const searchHost = presetSearchSlot || body;
      if (!presetView.searchBar.el.parentNode) {
        searchHost.appendChild(presetView.searchBar.el);
      }
      presetView.searchBar.setValue(presetSearchQuery);
    }

    if (!sections.length) {
      if (!presetView.emptySec) {
        const emptySec = hd.createElement("div");
        emptySec.className = "yd-sec";
        buildHelpHead(emptySec, "预设条目", null, "", null);
        const wrap = hd.createElement("div");
        wrap.className = "yd-chips yd-sec-body";
        const empty = hd.createElement("div");
        empty.className = "yd-muted";
        empty.textContent = "当前预设未检测到可管理的条目。";
        wrap.appendChild(empty);
        emptySec.appendChild(wrap);
        presetView.emptySec = emptySec;
      }
      presetView.cats = {};
      syncChildSequence(body, [presetView.emptySec], (!presetSearchSlot && presetView.searchBar) ? presetView.searchBar.el : null, null);
      return;
    }

    const presetHelpMap = PRESET_HELP_MAP;
    const hasQuery = Boolean(presetSearchQuery.trim());

    const categories = categorizePresetSections(sections);
    const nextCats = {};
    const desiredCatEls = [];

    categories.forEach(function (cat) {
      const matchedSections = [];
      cat.sections.forEach(function (sec) {
        if (!hasQuery) {
          matchedSections.push({ sec: sec, items: sec.items });
          return;
        }
        const matchedItems = sec.items.filter(function (it) {
          return matchesSearchQuery(presetSearchQuery, [it.label, sec.title, cat.title, resolveItemTooltip(it.id, it.label)]);
        });
        if (matchedItems.length) {
          matchedSections.push({ sec: sec, items: matchedItems });
        }
      });
      if (!matchedSections.length) return;

      const catSecKey = "cat:" + cat.key;
      let catRec = presetView.cats[cat.key];
      if (!catRec) {
        const catEl = hd.createElement("div");
        catEl.className = "yd-cat-group";
        catEl.setAttribute("data-yd-category", cat.key);
        catEl.setAttribute("data-yd-cat-key", catSecKey);

        const catHead = hd.createElement("div");
        catHead.className = "yd-cat-head";
        catHead.setAttribute("role", "button");
        catHead.tabIndex = 0;

        const catTitle = hd.createElement("span");
        catTitle.className = "yd-cat-title";

        const catRight = hd.createElement("div");
        catRight.className = "yd-cat-right";

        const catChev = hd.createElement("span");
        catChev.className = "yd-cat-chevron";
        catChev.setAttribute("aria-hidden", "true");
        catChev.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.chevronDown, {
          fill: "none",
          stroke: "currentColor",
          "stroke-width": 1.8,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        }));

        catRec = {
          el: catEl,
          headEl: catHead,
          titleEl: catTitle,
          secs: {},
        };

        function toggleCat() {
          if (Boolean(presetSearchQuery.trim())) return;
          closeHelpPopover();
          state.collapsedSections = toggleCollapsedSection(state.collapsedSections, catSecKey);
          savePanelState(state);
          const collapsedNow = Boolean(state.collapsedSections[catSecKey]);
          catEl.classList.toggle("is-collapsed", collapsedNow);
          catHead.setAttribute("aria-expanded", String(!collapsedNow));
        }
        catHead.addEventListener("click", toggleCat);
        catHead.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            toggleCat();
          }
        });

        catRight.appendChild(catChev);
        catHead.appendChild(catTitle);
        catHead.appendChild(catRight);
        catEl.appendChild(catHead);
      }

      const isCatCollapsed = hasQuery ? false : Boolean(state.collapsedSections && state.collapsedSections[catSecKey]);
      catRec.el.classList.toggle("is-collapsed", isCatCollapsed);
      catRec.headEl.setAttribute("aria-expanded", String(!isCatCollapsed));
      catRec.headEl.setAttribute("aria-label", "展开或收起「" + cat.title + "」");
      if (catRec.headEl.title) {
        catRec.headEl.removeAttribute("title");
      }
      if (catRec.titleEl.textContent !== cat.title) {
        catRec.titleEl.textContent = cat.title;
      }

      const nextSecs = {};
      const desiredSecEls = [];
      matchedSections.forEach(function (ms) {
        const sec = ms.sec;
        const visibleItems = ms.items;
        const helpKey = presetHelpMap[sec.key] || null;
        const ruleMeta = resolvePresetSectionRule(sec);
        let secRec = catRec.secs[sec.key];
        if (!secRec) {
          const secEl = hd.createElement("div");
          secEl.className = "yd-sec";
          secEl.setAttribute("data-yd-preset-group", sec.key);
          secRec = { el: secEl, wrap: null, items: {}, liveSec: sec, ruleEl: null };
          const headEl = buildHelpHead(secEl, sec.title, helpKey, "", null, {
            ruleBadge: ruleMeta.label,
            ruleTone: ruleMeta.key,
            getContext: function () {
              return { kind: "preset", title: secRec.liveSec.title, sec: secRec.liveSec };
            },
          });
          secRec.ruleEl = headEl ? headEl.querySelector(".yd-sec-rule") : null;
          const wrap = hd.createElement("div");
          wrap.className = "yd-chips yd-sec-body";
          secEl.appendChild(wrap);
          secRec.wrap = wrap;
        } else {
          secRec.liveSec = sec;
          if (secRec.ruleEl) {
            if (secRec.ruleEl.textContent !== ruleMeta.label) secRec.ruleEl.textContent = ruleMeta.label;
            secRec.ruleEl.classList.toggle("is-required", ruleMeta.key === "required");
            secRec.ruleEl.setAttribute("data-yd-rule-badge", ruleMeta.key);
          }
        }

        const nextItems = {};
        const desiredBtns = [];
        visibleItems.forEach(function (item) {
          let itemRec = secRec.items[item.id];
          if (!itemRec) {
            const btn = hd.createElement("button");
            btn.type = "button";
            btn.className = "yd-chip";
            btn.setAttribute("data-yd-item-id", item.id);
            itemRec = { btn: btn, item: item };
            btn.addEventListener("click", function () {
              const liveItem = itemRec.item;
              const liveGroupSec = secRec.liveSec;
              if (liveItem.selectType === "single" && liveItem.prompt.enabled && REQUIRED_SINGLE_GROUPS[liveGroupSec.key]) {
                showToast("「" + liveGroupSec.title + "」至少需保留一项开启");
                return;
              }
              const clickedSpec = liveGroupSec.key === "核心任务" ? getCoreTaskSpec(liveItem.id) : null;
              const toastCfg = (clickedSpec && clickedSpec.toastMsg)
                ? {
                    msg: clickedSpec.toastMsg,
                    tone: "warn",
                    durationMs: 4200,
                    actionLabel: "立即切回",
                    isTaskToast: true,
                    onAction: function () {
                      switchBackToContinue("已切回「续写故事」，恢复正常续写");
                    },
                  }
                : undefined;
              mutatePreset(function (p) {
                const targetSec = buildPresetSections(p.prompts || []).find(function (s) { return s.key === liveGroupSec.key; }) || liveGroupSec;
                applyDynamicToggle(p.prompts || [], targetSec, liveItem.id);
              }, toastCfg);
            });
          } else {
            itemRec.item = item;
          }

          itemRec.btn.classList.toggle("is-active", Boolean(item.prompt.enabled));
          if (itemRec.btn.textContent !== item.label) {
            itemRec.btn.textContent = item.label;
          }
          if (itemRec.btn.title) {
            itemRec.btn.removeAttribute("title");
          }

          nextItems[item.id] = itemRec;
          desiredBtns.push(itemRec.btn);
        });

        secRec.items = nextItems;
        syncChildSequence(secRec.wrap, desiredBtns, null, null);
        nextSecs[sec.key] = secRec;
        desiredSecEls.push(secRec.el);
      });

      catRec.secs = nextSecs;
      syncChildSequence(catRec.el, desiredSecEls, catRec.headEl, null);
      nextCats[cat.key] = catRec;
      desiredCatEls.push(catRec.el);
    });

    presetView.cats = nextCats;
    const bodyAnchor = (!presetSearchSlot && presetView.searchBar) ? presetView.searchBar.el : null;
    if (hasQuery && !desiredCatEls.length) {
      if (!presetView.searchEmptyEl) {
        presetView.searchEmptyEl = createSearchEmptyState("未找到匹配的功能条目。", function () {
          presetView.searchBar.clear();
        });
      }
      syncChildSequence(body, [presetView.searchEmptyEl], bodyAnchor, null);
    } else {
      syncChildSequence(body, desiredCatEls, bodyAnchor, null);
    }
  }

  return {
    renderPresetTab: renderPresetTab,
    resetView: function () {
      if (presetView && presetView.searchBar && presetView.searchBar.el && presetView.searchBar.el.parentNode) {
        presetView.searchBar.el.remove();
      }
      presetView = null;
    },
  };
}
