import { formatFloorDisplayTag, isVolumesModuleToggleOn, scanChatVolumes } from "../../core/memory/index.js";
import { loadMemoryPrefs } from "../../host/adapters.js";
import { resolveActiveCoreTask } from "../../core/prompts_tasks.js";

function createVolumesViewRenderer(deps) {
  const {
    hd,
    ICON_SPECS,
    createSvgIcon,
    openConfirmModal,
    loadAllChatMessagesSafe,
    openGenerateVolumeDialog,
    toggleSingleVolumeHidden,
    toggleCoveredFloorsHidden,
    deleteVolumeFloor,
    batchToggleVolumesHidden,
    batchToggleCoveredFloorsHidden,
    batchDeleteVolumeFloors,
    getFilterValue,
    getSearchQuery,
    createKeywordPillRow,
    syncSectionVisibility,
    observeChatId,
    setBannerWithLink,
    renderBatchBar,
    selection,
    createSelectCheckbox,
    setFloatingAddButton,
    onCreateVolume,
  } = deps;

  function matchesVolumeQuery(vol, query) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return true;
    const hay = [
      String(vol.title || ""),
      "#" + vol.messageId,
      String(vol.messageId),
      vol.isHidden ? "已隐藏" : (typeof vol.depth === "number" && vol.depth >= 0 ? ("d" + vol.depth) : ""),
      (Array.isArray(vol.keywords) ? vol.keywords.join(" ") : ""),
      String(vol.text || ""),
    ].join(" ").toLowerCase();
    return q.split(/\s+/).filter(Boolean).every(function (tok) { return hay.indexOf(tok) !== -1; });
  }

  function renderVolumesSection(view, preset, keepRawFloors) {
    syncSectionVisibility(view, "volumes");
    const prompts = preset && preset.prompts;
    const toggleOn = isVolumesModuleToggleOn(prompts);
    const activeTask = resolveActiveCoreTask(prompts);
    const isIdle = Boolean(activeTask && activeTask.id === "yd_task_idle");

    if (!toggleOn || isIdle) {
      setBannerWithLink(
        view.volumesDisabledBanner,
        !toggleOn
          ? "总结已关闭，已暂停新增与自动总结；已有总结不受影响。"
          : "空载模式下暂停自动总结；已有总结不受影响。",
        !toggleOn
      );
      view.volumesDisabledBanner.style.display = "";
    } else {
      view.volumesDisabledBanner.style.display = "none";
    }

    const loaded = loadAllChatMessagesSafe(false);
    observeChatId(loaded.chatId);
    view.latestMessages = loaded.messages || [];
    view.latestChatId = loaded.chatId;
    view.latestSessionOpen = Boolean(loaded.sessionOpen);

    const canAdd = Boolean(loaded.ok && loaded.sessionOpen && toggleOn);
    function syncVolumesFab(hiddenBySelect) {
      if (typeof setFloatingAddButton !== "function") return;
      if (hiddenBySelect) {
        setFloatingAddButton(null);
      } else {
        setFloatingAddButton({
          action: "new-volume",
          label: "新增总结",
          disabled: !canAdd,
          onClick: function () { if (typeof onCreateVolume === "function") onCreateVolume(); },
        });
      }
    }

    if (!loaded.ok) {
      view.errEl.textContent = loaded.error;
      view.errEl.style.display = "";
      view.volumesStatsEl.textContent = "无法读取聊天楼层";
      view.volumesSelectBtn.style.display = "none";
      view.batchBar.style.display = "none";
      view.feed.innerHTML = "";
      syncVolumesFab(false);
      return;
    }
    view.errEl.style.display = "none";

    if (!loaded.sessionOpen) {
      view.volumesStatsEl.textContent = "未打开聊天会话";
      view.volumesSelectBtn.style.display = "none";
      view.batchBar.style.display = "none";
      view.feed.innerHTML = "";
      const noChatEl = hd.createElement("div");
      noChatEl.className = "yd-mem-empty";
      noChatEl.setAttribute("data-yd-mem-no-chat", "true");
      noChatEl.textContent = "当前未打开聊天会话，请先打开一个对话后再管理总结。";
      view.feed.appendChild(noChatEl);
      syncVolumesFab(false);
      return;
    }

    const scan = scanChatVolumes(view.latestMessages);
    const allVols = scan.volumes;
    const filterVal = typeof getFilterValue === "function" ? getFilterValue() : "all";
    const searchQuery = typeof getSearchQuery === "function" ? String(getSearchQuery() || "") : "";
    const vols = allVols.filter(function (v) {
      if (filterVal === "enabled" && v.isHidden) return false;
      if (filterVal === "disabled" && !v.isHidden) return false;
      return matchesVolumeQuery(v, searchQuery);
    });
    const eligible = Math.max(0, scan.unrolledFloors.length - Math.max(0, keepRawFloors || 0));
    const memPrefs = loadMemoryPrefs();
    const floorDisplayMode = memPrefs.floorDisplayMode === "depth" ? "depth" : "floor";
    view.volumesStatsEl.textContent = (searchQuery.trim() || filterVal !== "all")
      ? ("匹配 " + vols.length + " / " + allVols.length + " 条 · 待总结 " + eligible + "/" + memPrefs.volumeBatchSize + " 层")
      : ("共 " + allVols.length + " 条 · 待总结 " + eligible + "/" + memPrefs.volumeBatchSize + " 层");

    const selectableIds = vols.map(function (v) { return v.id; });
    selection.pruneToKeys(selectableIds);
    const selectMode = selectableIds.length > 0 && selection.isActive();
    if (selectableIds.length === 0) selection.exit();

    view.volumesSelectBtn.style.display = selectableIds.length > 0 ? "" : "none";
    view.volumesSelectBtn.textContent = selectMode ? "完成" : "多选";
    view.volumesSelectBtn.classList.toggle("is-active", selectMode);
    syncVolumesFab(selectMode);

    if (selectMode) {
      const volById = {};
      vols.forEach(function (v) { volById[v.id] = v; });
      const pick = function (ids) { return ids.map(function (id) { return volById[id]; }).filter(Boolean); };
      renderBatchBar(view.batchBar, selectableIds, [
        {
          label: "启用",
          key: "enable",
          onClick: function (ids) {
            selection.exit();
            return batchToggleVolumesHidden(pick(ids), false, view.latestChatId);
          },
        },
        {
          label: "停用",
          key: "disable",
          onClick: function (ids) {
            selection.exit();
            return batchToggleVolumesHidden(pick(ids), true, view.latestChatId);
          },
        },
        {
          label: "隐藏原楼层",
          key: "hide-orig",
          onClick: function (ids) {
            selection.exit();
            return batchToggleCoveredFloorsHidden(pick(ids), true, view.latestChatId);
          },
        },
        {
          label: "恢复原楼层",
          key: "show-orig",
          onClick: function (ids) {
            selection.exit();
            return batchToggleCoveredFloorsHidden(pick(ids), false, view.latestChatId);
          },
        },
        {
          label: "删除",
          key: "delete",
          danger: true,
          onClick: function (ids) {
            const targets = pick(ids);
            if (!targets.length) return;
            const totalHidden = targets.reduce(function (sum, v) { return sum + (v.hiddenCoveredCount || 0); }, 0);
            const snapChatId = view.latestChatId;
            openConfirmModal({
              title: "批量删除总结楼层",
              message: "确认删除选中的 " + targets.length + " 卷总结？" + (totalHidden > 0 ? ("删除后将一并恢复这些卷隐藏的 " + totalHidden + " 条原楼层。") : "关联的原聊天存档不受影响。"),
              confirmLabel: "确认删除",
              cancelLabel: "取消",
              danger: true,
              isMemoryConfirm: true,
              onConfirm: function () {
                selection.exit();
                return batchDeleteVolumeFloors(targets, snapChatId);
              },
            });
          },
        },
      ]);
    } else {
      view.batchBar.style.display = "none";
    }

    view.feed.innerHTML = "";
    if (!vols.length) {
      const emptyEl = hd.createElement("div");
      emptyEl.className = "yd-mem-empty";
      emptyEl.textContent = (searchQuery.trim() || filterVal !== "all")
        ? "未找到匹配的总结条目。"
        : "暂无总结，点右下角 + 新增或点击输入栏「生成总结」。";
      view.feed.appendChild(emptyEl);
      return;
    }

    vols.forEach(function (vol) {
      const isSelected = selectMode && selection.has(vol.id);
      const card = hd.createElement("div");
      card.className = "yd-mem-card" + (vol.isHidden ? " is-far" : "") + (isSelected ? " is-selected" : "") + (selectMode ? " is-selectable" : "");
      card.setAttribute("data-yd-volume-id", vol.id);
      card.setAttribute("data-yd-volume-floor", String(vol.messageId));

      const cardHead = hd.createElement("div");
      cardHead.className = "yd-mem-card-head";
      const metaLeft = hd.createElement("div");
      metaLeft.className = "yd-mem-card-meta";

      if (selectMode) {
        metaLeft.appendChild(createSelectCheckbox(vol.id, isSelected));
        card.addEventListener("click", function (ev) {
          if (ev.target && ev.target.closest && ev.target.closest("input, button")) return;
          selection.toggle(vol.id);
        });
      } else {
        const sw = hd.createElement("button");
        sw.type = "button";
        sw.className = "yd-switch" + (vol.isHidden ? "" : " is-checked");
        sw.setAttribute("role", "switch");
        sw.setAttribute("aria-checked", String(!vol.isHidden));
        sw.setAttribute("aria-label", "启用 " + vol.title);
        sw.title = vol.isHidden ? "启用本卷（发给 AI）" : "停用本卷（保留楼层，不发给 AI）";
        sw.setAttribute("data-yd-vol-toggle", vol.id);
        const thumb = hd.createElement("span");
        thumb.className = "yd-switch-thumb";
        sw.appendChild(thumb);
        sw.addEventListener("click", function () {
          toggleSingleVolumeHidden(vol, !vol.isHidden, view.latestChatId);
        });
        metaLeft.appendChild(sw);
      }

      const titleEl = hd.createElement("span");
      titleEl.className = "yd-mem-vol-title";
      titleEl.textContent = vol.title;
      const floorSpan = hd.createElement("span");
      floorSpan.className = "yd-mem-floor";
      floorSpan.textContent = formatFloorDisplayTag(vol.messageId, vol.depth, vol.isHidden, floorDisplayMode, {
        showLatest: true,
        hiddenLabel: "未计深度",
      });
      metaLeft.appendChild(titleEl);
      metaLeft.appendChild(floorSpan);

      if (vol.coveredCount > 0) {
        const hidePill = hd.createElement("span");
        hidePill.className = "yd-mem-arch-pill";
        hidePill.textContent = vol.hiddenCoveredCount === vol.coveredCount
          ? ("原楼层已隐藏(" + vol.coveredCount + ")")
          : (vol.hiddenCoveredCount > 0 ? ("部分隐藏(" + vol.hiddenCoveredCount + "/" + vol.coveredCount + ")") : ("原楼层可见(" + vol.coveredCount + ")"));
        metaLeft.appendChild(hidePill);
      }
      cardHead.appendChild(metaLeft);

      if (!selectMode) {
        const acts = hd.createElement("div");
        acts.className = "yd-mem-card-actions";

        const editBtn = hd.createElement("button");
        editBtn.type = "button";
        editBtn.className = "yd-icon-action";
        editBtn.title = "编辑";
        editBtn.setAttribute("data-yd-vol-edit", vol.id);
        editBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.pencil, {
          fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
        }));
        editBtn.addEventListener("click", function () {
          openGenerateVolumeDialog(vol);
        });

        const delBtn = hd.createElement("button");
        delBtn.type = "button";
        delBtn.className = "yd-icon-action is-danger";
        delBtn.title = "删除";
        delBtn.setAttribute("data-yd-vol-del", vol.id);
        delBtn.appendChild(createSvgIcon("0 0 24 24", ICON_SPECS.trash, {
          fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round",
        }));
        delBtn.addEventListener("click", function () {
          const snapChatId = view.latestChatId;
          openConfirmModal({
            title: "删除总结楼层",
            message: "确认删除「" + vol.title + "」（#" + vol.messageId + "）？" + (vol.hiddenCoveredCount > 0 ? ("删除后将一并恢复该卷隐藏的 " + vol.hiddenCoveredCount + " 条原楼层。") : "关联的原聊天存档不受影响。"),
            confirmLabel: "确认删除",
            cancelLabel: "取消",
            danger: true,
            isMemoryConfirm: true,
            onConfirm: function () {
              return deleteVolumeFloor(vol, snapChatId);
            },
          });
        });

        acts.appendChild(editBtn);
        acts.appendChild(delBtn);
        cardHead.appendChild(acts);
      }

      card.appendChild(cardHead);

      const kwRow = typeof createKeywordPillRow === "function" ? createKeywordPillRow(vol.keywords, searchQuery) : null;
      if (kwRow) card.appendChild(kwRow);

      const textDiv = hd.createElement("div");
      textDiv.className = "yd-mem-text";
      textDiv.textContent = vol.text || "（空内容）";
      card.appendChild(textDiv);

      if (!selectMode && vol.coveredCount > 0) {
        const foot = hd.createElement("div");
        foot.className = "yd-mem-card-foot";
        const allHidden = vol.hiddenCoveredCount === vol.coveredCount;
        const hideBtn = hd.createElement("button");
        hideBtn.type = "button";
        hideBtn.className = "yd-mini-link";
        hideBtn.setAttribute("data-yd-vol-hide-toggle", vol.id);
        hideBtn.textContent = allHidden ? "恢复原楼层" : "隐藏原楼层";
        hideBtn.addEventListener("click", function () {
          toggleCoveredFloorsHidden(vol, !allHidden, view.latestChatId);
        });
        foot.appendChild(hideBtn);
        card.appendChild(foot);
      }

      view.feed.appendChild(card);
    });
  }

  return renderVolumesSection;
}
export { createVolumesViewRenderer };
