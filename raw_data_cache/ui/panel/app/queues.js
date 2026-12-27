// Unified async queue & single-flight coordinator for panel background tasks.
function createBackgroundQueues(store) {
  function createSerialQueue(onCleaned) {
    let tail = Promise.resolve();
    return function enqueue(taskFn) {
      const run = tail.then(async function () {
        if (store.isCleaned()) return onCleaned ? onCleaned() : undefined;
        return taskFn();
      });
      tail = run.catch(function () {});
      return run;
    };
  }

  const runVolumeOp = createSerialQueue(function () {
    return { ok: false, error: "面板已关闭，操作已取消" };
  });
  const enqueueNotes = createSerialQueue();
  const enqueueProfile = createSerialQueue();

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
    enqueueProfile: enqueueProfile,
    runAutoVolume: runAutoVolume,
  };
}

export { createBackgroundQueues };
