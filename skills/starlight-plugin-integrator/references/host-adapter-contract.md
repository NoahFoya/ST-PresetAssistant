# HostAdapter 与 StarlightPluginController 接入契约

完整 TypeScript 定义见 `starlight-core/runtime/host-adapter.d.ts`、`composer.d.ts` 与 `memory-engine.d.ts`。

## 1. 标准接口

### `StorageAdapter`
```ts
interface StorageAdapter {
  get(key: string): unknown;
  set(key: string, value: unknown): void;
  remove(key: string): void;
}
```
> 若目标前端是同步 `localStorage`，直接调用 `createLocalStorageAdapter("starlight_preset_")`；若使用异步 IndexedDB/Electron IPC，可在启动时预热一份内存缓存传入 `createMemoryStorageAdapter(initial)`，并在 `subscribe` 回调中异步落盘。

### `HostBridge`
```ts
interface HostBridge {
  getStoryContext?: () => StoryContext | null;
  onConfigChange?: (config: SessionConfig, modelParams: ModelParams) => void;
  onRequestVolumeRecap?: (batch, snapshot) => unknown;
  onSelectStoryOption?: (option, mode: "fill" | "send") => void;
}
```

## 2. React / Next.js / Vite 接入示例

```tsx
import { useEffect, useState } from "react";
import { createLocalStorageAdapter, createPluginController } from "starlight-core/runtime/host-adapter.mjs";
import { mountStarlightPanel } from "starlight-core/ui/floating-panel.mjs";

export function useStarlightPlugin(assets, hostBridge) {
  const [controller] = useState(() =>
    createPluginController({
      ...assets,
      storage: createLocalStorageAdapter("myapp_starlight_"),
      hostBridge,
    })
  );
  const [snapshot, setSnapshot] = useState(() => controller.getSnapshot());

  useEffect(() => {
    const unsub = controller.subscribe((next) => setSnapshot(next));
    const el = mountStarlightPanel(document.body, controller);
    return () => {
      unsub();
      el.remove();
    };
  }, [controller]);

  return { controller, snapshot };
}
```

## 3. Vue 3 接入示例

```ts
import { onMounted, onUnmounted, shallowRef } from "vue";
import { createLocalStorageAdapter, createPluginController } from "starlight-core/runtime/host-adapter.mjs";
import { mountStarlightPanel } from "starlight-core/ui/floating-panel.mjs";

export function useStarlight(assets, hostBridge) {
  const controller = createPluginController({
    ...assets,
    storage: createLocalStorageAdapter("myapp_starlight_"),
    hostBridge,
  });
  const snapshot = shallowRef(controller.getSnapshot());
  let unsub, el;
  onMounted(() => {
    unsub = controller.subscribe((s) => (snapshot.value = s));
    el = mountStarlightPanel(document.body, controller);
  });
  onUnmounted(() => {
    unsub?.();
    el?.remove();
  });
  return { controller, snapshot };
}
```

## 4. Electron 主进程 / 渲染进程分工
- **主进程（Node.js）**：如需本地文件级工作区持久化，复用 `runtime/workspace.mjs`（`loadCoreAssets`、`initWorkspace`、`renderReadableNotesMarkdown`）暴露 IPC 通道。
- **渲染进程（Browser）**：纯导入 `runtime/host-adapter.mjs` 与 `ui/floating-panel.mjs`，通过 IPC 读写主进程状态，保持渲染层零 `node:*` 依赖。

## 5. 请求/响应闭环
```js
// 1. 发包前
const payload = controller.composeTurn({ userInput });
// -> payload.messages (含 cache_control: "ephemeral")
// -> payload.model_params (13 项标准参数，按宿主 API 映射排除互斥项)
const rawReply = await callHostLlm(payload.messages, payload.model_params);

// 2. 回复结束后（自动净化思考标签、分离正文、守卫写入笔记/场景/摘要）
const parsed = controller.processAssistantReply({ rawText: rawReply, userInput });
// parsed.narrative -> 展示给用户的纯净正文
// parsed.options -> 可交互剧情选项（不写入下轮历史）
// parsed.should_trigger_auto_volume -> 是否达到自动分卷阈值
```
