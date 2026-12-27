// Centralized lightweight state store for panel lifecycle and runtime flags.
function createPanelStore(initialState) {
  const runtime = {
    cleaned: false,
    selfUpdateCount: 0,
    autoVolumeRunning: false,
    pendingNotesGen: null,
    pendingAutoVolumeAfterGen: false,
    lastSettledNoteMsgKey: "",
  };
  const ui = initialState && typeof initialState === "object" ? initialState : {};

  return {
    ui: ui,
    runtime: runtime,
    isCleaned: function () { return runtime.cleaned; },
    markCleaned: function () { runtime.cleaned = true; },
    beginSelfUpdate: function () { runtime.selfUpdateCount += 1; },
    endSelfUpdate: function () { runtime.selfUpdateCount = Math.max(0, runtime.selfUpdateCount - 1); },
    isSelfUpdating: function () { return runtime.selfUpdateCount > 0; },
    setAutoVolumeRunning: function (flag) { runtime.autoVolumeRunning = Boolean(flag); },
    isAutoVolumeRunning: function () { return runtime.autoVolumeRunning; },
  };
}

export { createPanelStore };
