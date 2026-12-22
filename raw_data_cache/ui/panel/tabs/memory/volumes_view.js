import { VOLUMES_MODULE_ID } from "../../core/constants.js";
import { isVolumesModuleToggleOn, scanChatVolumes } from "../../core/memory/index.js";
import { loadMemoryPrefs } from "../../host/adapters.js";
import { resolveActiveCoreTask } from "../../core/prompts_tasks.js";

function createVolumesViewRenderer(deps) {
  const { hd, ICON_SPECS, createSvgIcon, showToast, openConfirmModal, loadAllChatMessagesSafe, openGenerateVolumeDialog, toggleSingleVolumeHidden, toggleCoveredFloorsHidden, deleteVolumeFloor, syncSectionVisibility, observeChatId } = deps;
  function renderVolumesSection(view, preset, keepRawFloors) {
    syncSectionVisibility(view, "volumes");
    const prompts = preset && preset.prompts;
    const toggleOn = isVolumesModuleToggleOn(prompts);
    const activeTask = resolveActiveCoreTask(prompts);
    const isIdle = Boolean(activeTask && activeTask.id === "yd_task_idle");
    view.catDescEl.textContent = "每卷以独立总结楼层（<recap>）插入区间之后并隐藏原楼层；生成时参考全部已有总结。";
    view.volumesDisabledBanner.textContent = !toggleOn
      ? "当前已关闭「启用总结」，已暂停自动总结与新插入操作；已有总结楼层维持原样。"
      : "当前处于「空载模式」，已暂停自动总结；已有总结楼层维持原样。";
    view.volumesDisabledBanner.style.display = (!toggleOn || isIdle) ? "" : "none";

    const loaded = loadAllChatMessagesSafe(false);
    observeChatId(loaded.chatId);
    view.latestMessages = loaded.messages || [];
    view.latestChatId = loaded.chatId;
    view.latestSessionOpen = Boolean(loaded.sessionOpen);

    const canAdd = Boolean(loaded.ok && loaded.sessionOpen && toggleOn);
    view.addVolBtn.disabled = false;
    view.addVolBtn.classList.toggle("is-disabled", !canAdd);
    view.addVolBtn.setAttribute("aria-disabled", String(!canAdd));

    if (!loaded.ok) {
      view.errEl.textContent = loaded.error;
      view.errEl.style.display = "";
      view.volumesStatsEl.textContent = "无法读取聊天楼层";
      if (view.headCountEl) view.headCountEl.textContent = "";
      view.feed.innerHTML = "";
      return;
    }
    view.errEl.style.display = "none";

    if (!loaded.sessionOpen) {
      view.volumesStatsEl.textContent = "未打开聊天会话";
      if (view.headCountEl) view.headCountEl.textContent = "0 卷";
      view.feed.innerHTML = "";
      const noChatEl = hd.createElement("div");
      noChatEl.className = "yd-mem-empty";
      noChatEl.setAttribute("data-yd-mem-no-chat", "true");
      noChatEl.textContent = "当前未打开聊天会话，请先打开一个对话后再管理总结。";
      view.feed.appendChild(noChatEl);
      return;
    }

    const scan = scanChatVolumes(view.latestMessages);
    const vols = scan.volumes;
    const eligible = Math.max(0, scan.unrolledFloors.length - Math.max(0, keepRawFloors || 0));
    const memPrefs = loadMemoryPrefs();
    view.volumesStatsEl.textContent = "已归 " + vols.length + " 卷 · 待归卷 " + eligible + "/" + memPrefs.volumeBatchSize + " 楼";
    if (view.headCountEl) view.headCountEl.textContent = vols.length + " 卷";

    view.feed.innerHTML = "";
    if (!vols.length) {
      const emptyEl = hd.createElement("div");
      emptyEl.className = "yd-mem-empty";
      emptyEl.textContent = "当前暂无独立总结楼层。点击上方「+ 生成总结」或输入栏快捷按钮即可生成并插入。";
      view.feed.appendChild(emptyEl);
      return;
    }

    vols.forEach(function (vol) {
      const card = hd.createElement("div");
      card.className = "yd-mem-card" + (vol.isHidden ? " is-far" : "");
      card.setAttribute("data-yd-volume-id", vol.id);
      card.setAttribute("data-yd-volume-floor", String(vol.messageId));

      const cardHead = hd.createElement("div");
      cardHead.className = "yd-mem-card-head";
      const metaLeft = hd.createElement("div");
      metaLeft.className = "yd-mem-card-meta";
      const badge = hd.createElement("span");
      badge.className = "yd-mem-badge is-recap";
      badge.textContent = vol.title;
      const floorSpan = hd.createElement("span");
      floorSpan.className = "yd-mem-floor";
      floorSpan.textContent = "#" + vol.messageId;
      const statusPill = hd.createElement("span");
      statusPill.className = vol.isHidden ? "yd-mem-arch-pill" : "yd-mem-cat-pill";
      statusPill.textContent = vol.isHidden ? "已停用" : "发送中";
      metaLeft.appendChild(badge);
      metaLeft.appendChild(floorSpan);
      metaLeft.appendChild(statusPill);
      if (vol.coveredCount > 0) {
        const hidePill = hd.createElement("span");
        hidePill.className = "yd-mem-arch-pill";
        hidePill.textContent = vol.hiddenCoveredCount === vol.coveredCount
          ? ("原楼层已隐藏(" + vol.coveredCount + ")")
          : (vol.hiddenCoveredCount > 0 ? ("部分隐藏(" + vol.hiddenCoveredCount + "/" + vol.coveredCount + ")") : ("原楼层可见(" + vol.coveredCount + ")"));
        metaLeft.appendChild(hidePill);
      }

      const delBtn = hd.createElement("button");
      delBtn.type = "button";
      delBtn.className = "yd-icon-action is-danger";
      delBtn.title = "删除该总结楼层";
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

      cardHead.appendChild(metaLeft);
      cardHead.appendChild(delBtn);
      card.appendChild(cardHead);

      const textDiv = hd.createElement("div");
      textDiv.className = "yd-mem-text";
      textDiv.textContent = vol.text || "（空内容）";
      card.appendChild(textDiv);

      const actRow = hd.createElement("div");
      actRow.className = "yd-mem-vol-actions";

      const enBtn = hd.createElement("button");
      enBtn.type = "button";
      enBtn.className = "yd-mini-link" + (vol.isHidden ? "" : " is-active");
      enBtn.setAttribute("data-yd-vol-toggle", vol.id);
      enBtn.textContent = vol.isHidden ? "启用本卷" : "停用本卷";
      enBtn.addEventListener("click", function () {
        toggleSingleVolumeHidden(vol, !vol.isHidden, view.latestChatId);
      });
      actRow.appendChild(enBtn);

      if (vol.coveredCount > 0) {
        const allHidden = vol.hiddenCoveredCount === vol.coveredCount;
        const hideBtn = hd.createElement("button");
        hideBtn.type = "button";
        hideBtn.className = "yd-mini-link";
        hideBtn.setAttribute("data-yd-vol-hide-toggle", vol.id);
        hideBtn.textContent = allHidden ? "恢复原楼层" : "隐藏原楼层";
        hideBtn.addEventListener("click", function () {
          toggleCoveredFloorsHidden(vol, !allHidden, view.latestChatId);
        });
        actRow.appendChild(hideBtn);
      }

      const editBtn = hd.createElement("button");
      editBtn.type = "button";
      editBtn.className = "yd-mini-link";
      editBtn.setAttribute("data-yd-vol-edit", vol.id);
      editBtn.textContent = "编辑";
      editBtn.addEventListener("click", function () {
        openGenerateVolumeDialog(vol);
      });
      actRow.appendChild(editBtn);

      card.appendChild(actRow);
      view.feed.appendChild(card);
    });
  }

  return renderVolumesSection;
}
export { createVolumesViewRenderer };
