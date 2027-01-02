import type { StarlightPluginController } from "../runtime/host-adapter.d.ts";

export interface MountStarlightPanelOptions {
  tagName?: string;
  initialOpen?: boolean;
  cssUrl?: string;
}

export interface StarlightFloatingPanelElement extends HTMLElement {
  open: boolean;
  setController(controller: StarlightPluginController, options?: MountStarlightPanelOptions): void;
  render(): void;
}

export const StarlightFloatingPanel: (new () => StarlightFloatingPanelElement) | null;
export function registerStarlightPanel(tagName?: string): boolean;
export function mountStarlightPanel(
  target: Element | string | null | undefined,
  controller: StarlightPluginController,
  options?: MountStarlightPanelOptions
): StarlightFloatingPanelElement;
