import type { TOverrides } from "@satd/keymap";

import type { TPanel } from "../core/enums/panel.enum.ts";
import type { ICanvasSettings, IEditorSettings, IHalvesSettings, IHudSettings, ISettings } from "../core/types/settings.type.ts";
import type { ISettingsState } from "../core/types/state/settings-state.type.ts";
import type { IViewOptions } from "../core/types/view.type.ts";

import { create } from "zustand";
import { DEFAULT_SETTINGS } from "../core/consts/settings.const.ts";
import { SETTINGS_STORAGE_KEY } from "../core/consts/storage-prefix.const.ts";
import { EPanel } from "../core/enums/panel.enum.ts";
import { isOnlyShown, putShownBack } from "../core/project/shown.helper.ts";
import { changeCanvas, changeEditor, changeHalves, changeHud, changeShortcuts, keepViewOptions, readSettings, resizePanel, setSideCollapsed, togglePanel, toLeftSettings, toSettingsRecord } from "../core/settings/settings.helper.ts";
import { readStorage, writeStorage } from "../core/storage/storage.helper.ts";



/**
 * @description
 * Check if settings that nobody made in this window open the side panel beside the text. It gives way until it is known that there is room for both,
 * for it was not asked for here, where it would take the place of the text.
 *
 * @param settings - The settings
 * @param before - The settings before them
 * @returns True if they do, false otherwise
 */
function isOpenedBeside(settings: ISettings, before: ISettings): boolean {
  return before.panels[EPanel.SIDE].collapsed && !settings.panels[EPanel.SIDE].collapsed && !settings.panels[EPanel.SHEET].collapsed;
}

/**
 * @description
 * State management store for the user's settings.
 * It starts from what the browser kept, read through the check that makes whole settings of anything.
 */
export const useSettingsStore = create<ISettingsState>((set, get) => {
  /**
   * @description
   * Change the settings and keep them in the browser, unless they are the ones already there. Values that only show while they are gone through
   * in the command menu are not kept, which every other window would go by, and are put back before anything else is.
   *
   * @param change - Makes the settings after the change of the ones before it
   * @param displaced - Whether the side panel gives way to the text after it, as it does or does not before unless given
   */
  const apply = (change: (settings: ISettings) => ISettings, displaced: boolean = get().displaced): void => {
    if (isOnlyShown()) {
      set({ settings: change(get().settings), displaced });

      return;
    }

    putShownBack();

    const settings = change(get().settings);

    if (settings !== get().settings || displaced !== get().displaced) {
      set({ settings, displaced, isKept: writeStorage(SETTINGS_STORAGE_KEY, toSettingsRecord(toLeftSettings(settings, displaced))) });
    }
  };

  return {

    /**
     * @description
     * The settings as they are now, which are what the browser keeps but for a value that only shows
     */
    settings: readStorage(SETTINGS_STORAGE_KEY, readSettings),

    /**
     * @description
     * Whether the browser keeps the settings, which it is taken to until it does not
     */
    isKept: true,

    /**
     * @description
     * Whether the side panel is closed in this window for want of room beside the text alone
     */
    displaced: false,

    /**
     * @description
     * Set how wide a panel is. A width a panel cannot have is brought to the nearest one it can.
     *
     * @param panel - The panel to resize
     * @param width - The width asked for, in CSS pixels
     */
    resizePanel(panel: TPanel, width: number): void {
      apply(settings => resizePanel(settings, panel, width));
    },

    /**
     * @description
     * Collapse a panel that is open, or open one that is collapsed, at the width it had
     *
     * @param panel - The panel to toggle
     */
    togglePanel(panel: TPanel): void {
      // A side panel that is toggled is as the user wants it from then on.
      apply(settings => togglePanel(settings, panel), get().displaced && panel !== EPanel.SIDE);
    },

    /**
     * @description
     * Close the side panel for want of room beside the text, or open it again once there is room
     *
     * @param displaced - Whether it is to give way
     */
    displaceSide(displaced: boolean): void {
      apply(settings => setSideCollapsed(settings, displaced), displaced);
    },

    /**
     * @description
     * Change how the halves of the side panel share it
     *
     * @param change - What of it changes
     */
    setHalves(change: Partial<IHalvesSettings>): void {
      apply(settings => changeHalves(settings, change));
    },

    /**
     * @description
     * Keep the view options, for the editor to open with
     *
     * @param options - The view options
     */
    keepViewOptions(options: IViewOptions): void {
      apply(settings => keepViewOptions(settings, options));
    },

    /**
     * @description
     * Change how the canvas behaves
     *
     * @param change - What of the canvas changes
     */
    setCanvas(change: Partial<ICanvasSettings>): void {
      apply(settings => changeCanvas(settings, change));
    },

    /**
     * @description
     * Change what the editor looks like, what it starts new things with, what its panels show, or what it asks before doing
     *
     * @param change - What of the editor changes
     */
    setEditor(change: Partial<IEditorSettings>): void {
      apply(settings => changeEditor(settings, change));
    },

    /**
     * @description
     * Change what shows of the HUD and of SA-MP
     *
     * @param change - What of it changes
     */
    setHud(change: Partial<IHudSettings>): void {
      apply(settings => changeHud(settings, change));
    },

    /**
     * @description
     * Take the user's own shortcuts
     *
     * @param shortcuts - The user's own shortcuts
     */
    setShortcuts(shortcuts: TOverrides): void {
      apply(settings => changeShortcuts(settings, shortcuts));
    },

    /**
     * @description
     * Take whole settings in place of the current ones
     *
     * @param settings - The settings to take
     */
    replace(settings: ISettings): void {
      const displaced = isOpenedBeside(settings, get().settings);

      apply(() => displaced ? setSideCollapsed(settings, true) : settings, displaced);
    },

    /**
     * @description
     * Put every setting back to its default
     */
    reset(): void {
      apply(() => DEFAULT_SETTINGS, false);
    },

    /**
     * @description
     * Take the settings as another window of the editor has just kept them. A side panel that gives way in this one still does.
     */
    follow(): void {
      putShownBack();

      const settings = readStorage(SETTINGS_STORAGE_KEY, readSettings);
      const displaced = (get().displaced && !settings.panels[EPanel.SIDE].collapsed) || isOpenedBeside(settings, get().settings);

      set({ settings: displaced ? setSideCollapsed(settings, true) : settings, displaced });
    },

    /**
     * @description
     * Have the browser keep the settings as they are, in place of whatever it has
     */
    keep(): void {
      putShownBack();
      set({ isKept: writeStorage(SETTINGS_STORAGE_KEY, toSettingsRecord(toLeftSettings(get().settings, get().displaced))) });
    },
  };
});
