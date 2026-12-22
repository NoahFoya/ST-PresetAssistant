// Unified async queue & single-flight coordinator for panel background tasks.
function createBackgroundQueues(store) {
  let volumeOpQueue = Promise.resolve();
  let notesQueue = Promise.resolve();
  let draftSanitizeQueue = Promise.resolve();

  function runVolumeOp(taskFn) {
    const run = volumeOpQueue.then(async function () {
      if (store.isCleaned()) return { ok: false, error: "面板已关闭，操作已取消" };
      return taskFn();
    });
    volumeOpQueue = run.catch(function () {});
    return run;
  }

  function enqueueNotes(taskFn) {
    notesQueue = notesQueue.then(async function () {
      if (store.isCleaned()) return;
      return taskFn();
    }).catch(function () {});
    return notesQueue;
  }

  function enqueueDraft(taskFn) {
    draftSanitizeQueue = draftSanitizeQueue.then(async function () {
      if (store.isCleaned()) return;
      return taskFn();
    }).catch(function () {});
    return draftSanitizeQueue;
  }

  async function runAutoVolume(taskFn) {
    if (store.isCleaned() || store.isAutoVolumeRunning()) return;
    store.setAutoVolumeRunning(true);
    try {
      await taskFn();
    } finally {
      store.setAutoVolumeRunning(false);
    }
  }

  return {
    runVolumeOp: runVolumeOp,
    enqueueNotes: enqueueNotes,
    enqueueDraft: enqueueDraft,
    runAutoVolume: runAutoVolume,
  };
}

export { createBackgroundQueues };
