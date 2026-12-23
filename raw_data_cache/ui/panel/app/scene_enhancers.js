// Post-render DOM enhancers for <scene> status bars and <update_notes> op badges.
function enhanceSceneCards(hd) {
  if (!hd || typeof hd.querySelectorAll !== "function") return;
  const nodes = hd.querySelectorAll("#chat .yd-scene-card .yd-scene-text, #chat .custom-yd-scene-card .custom-yd-scene-text");
  if (!nodes || !nodes.length) return;
  for (let i = 0; i < nodes.length; i++) {
    const el = nodes[i];
    if (!el || (el.getAttribute && el.getAttribute("data-yd-scene-enhanced") === "1")) continue;
    if (el.setAttribute) el.setAttribute("data-yd-scene-enhanced", "1");
    const raw = String(el.textContent || "").trim();
    const parts = raw.split("｜").map(function (s) { return s.trim(); });
    if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) continue;
    el.classList.add("is-segmented");
    el.innerHTML = "";
    for (let j = 0; j < parts.length; j++) {
      if (j > 0) {
        const sep = hd.createElement("span");
        sep.className = "yd-scene-sep";
        sep.setAttribute("aria-hidden", "true");
        el.appendChild(sep);
      }
      const seg = hd.createElement("span");
      seg.className = "yd-scene-seg";
      seg.textContent = parts[j];
      el.appendChild(seg);
    }
  }
}

function enhanceNotesCards(hd) {
  if (!hd || typeof hd.querySelectorAll !== "function") return;
  const nodes = hd.querySelectorAll("#chat .yd-notes-box .yd-notes-body li, #chat .yd-notes-box .yd-notes-body p, #chat .custom-yd-notes-box .custom-yd-notes-body li, #chat .custom-yd-notes-box .custom-yd-notes-body p");
  if (!nodes || !nodes.length) return;
  for (let i = 0; i < nodes.length; i++) {
    const el = nodes[i];
    if (!el || (el.getAttribute && el.getAttribute("data-yd-note-op-enhanced") === "1")) continue;
    const raw = String(el.textContent || "").trim();
    const m = raw.match(/^\[([^\]]+)\]\s*(.*)$/);
    if (!m) continue;
    const parts = String(m[1] || "").split(/[|｜]/).map(function (s) { return s.trim(); });
    const action = parts[0] || "";
    if (action !== "新增" && action !== "修改" && action !== "删除" && action !== "归档") continue;
    if (el.setAttribute) el.setAttribute("data-yd-note-op-enhanced", "1");
    el.innerHTML = "";
    const tag = hd.createElement("span");
    tag.className = "yd-note-op-tag" + ((action === "归档" || action === "删除") ? " is-archive" : "");
    tag.textContent = parts.join(" · ");
    const txt = hd.createElement("span");
    txt.className = "yd-note-op-text";
    txt.textContent = String(m[2] || "").trim();
    el.appendChild(tag);
    if (txt.textContent) el.appendChild(txt);
  }
}

export { enhanceSceneCards, enhanceNotesCards };
