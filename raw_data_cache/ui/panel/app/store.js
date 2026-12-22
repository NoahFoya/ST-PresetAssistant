// Centralized lightweight state store for panel lifecycle and runtime flags.
function createPanelStore(initialState) {
  const listeners = new Set();
  const runtime = {
    cleaned: false,
    selfUpdateCount: 0,
    autoVolumeRunning: false,
    pendingNotesGen: null,
    lastSettledNoteMsgKey: "",
    lastSavedPresetKey: "",
    lastLoadedPresetName: "",
  };
  const ui = initialState && typeof initialState === "object" ? initialState : {};

  function notify(topic) {
    listeners.forEach(function (fn) {
      try { fn(topic, snapshot()); } catch (e) {}
    });
  }

  function snapshot() {
    return {
      cleaned: runtime.cleaned,
      selfUpdateCount: runtime.selfUpdateCount,
      autoVolumeRunning: runtime.autoVolumeRunning,
      open: Boolean(ui.open),
      activeTab: ui.activeTab || "preset",
    };
  }

  return {
    ui: ui,
    runtime: runtime,
    isCleaned: function () { return runtime.cleaned; },
    markCleaned: function () {
      if (runtime.cleaned) return;
      runtime.cleaned = true;
      notify("lifecycle");
    },
    beginSelfUpdate: function () {
      runtime.selfUpdateCount += 1;
      notify("selfUpdate");
    },
    endSelfUpdate: function () {
      runtime.selfUpdateCount = Math.max(0, runtime.selfUpdateCount - 1);
      notify("selfUpdate");
    },
    isSelfUpdating: function () { return runtime.selfUpdateCount > 0; },
    getSelfUpdateCount: function () { return runtime.selfUpdateCount; },
    setAutoVolumeRunning: function (flag) {
      runtime.autoVolumeRunning = Boolean(flag);
      notify("autoVolume");
    },
    isAutoVolumeRunning: function () { return runtime.autoVolumeRunning; },
    subscribe: function (fn) {
      if (typeof fn !== "function") return function () {};
      listeners.add(fn);
      return function () { listeners.delete(fn); };
    },
    dispose: function () {
      listeners.clear();
    },
  };
}

export { createPanelStore };
