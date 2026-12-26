import type { TNullable } from "@eoussama/core";

import type { TReach } from "../core/enums/reach.enum.ts";
import type { IExportSettings, IPawnSettings, IPictureSettings, IReadTextDraw } from "../core/types/export.type.ts";
import type { IExportState } from "../core/types/state/export-state.type.ts";

import { create } from "zustand";

import { DEFAULT_EXPORT_SETTINGS } from "../core/consts/export.const.ts";
import { EReach } from "../core/enums/reach.enum.ts";



/**
 * @description
 * State management store for how the project being edited is exported.
 * It starts with a project that is exported as every new one is, and with pictures of all of the screen.
 */
export const useExportStore = create<IExportState>((set, get) => ({

  /**
   * @description
   * How the project is exported
   */
  settings: DEFAULT_EXPORT_SETTINGS,

  /**
   * @description
   * What of the screen the picture is of
   */
  area: EReach.ALL,

  /**
   * @description
   * Take how a project that was opened is exported
   *
   * @param settings - How the project is exported, or null for one that says nothing of it
   */
  open(settings: TNullable<IExportSettings>): void {
    set({ settings: settings ?? DEFAULT_EXPORT_SETTINGS, area: EReach.ALL });
  },

  /**
   * @description
   * Change options the project is written as Pawn code with
   *
   * @param change - The options to change
   */
  setPawn(change: Partial<IPawnSettings>): void {
    const { settings } = get();

    set({ settings: { ...settings, pawn: { ...settings.pawn, ...change } } });
  },

  /**
   * @description
   * Change options the project is painted as a picture with
   *
   * @param change - The options to change
   */
  setPicture(change: Partial<IPictureSettings>): void {
    const { settings } = get();

    set({ settings: { ...settings, picture: { ...settings.picture, ...change } } });
  },

  /**
   * @description
   * Set what of the screen the picture is of
   *
   * @param area - What of it
   */
  setArea(area: TReach): void {
    set({ area });
  },

  /**
   * @description
   * Remember what was read of the code some TextDraws were imported from
   *
   * @param read - What was read, each under the id of its TextDraw
   */
  remember(read: Readonly<Record<string, IReadTextDraw>>): void {
    const { settings } = get();

    if (Object.keys(read).length > 0) {
      set({ settings: { ...settings, read: { ...settings.read, ...read } } });
    }
  },

  /**
   * @description
   * Let go of what was read of the code some TextDraws were imported from
   *
   * @param ids - The ids of the TextDraws
   */
  forget(ids: ReadonlyArray<string>): void {
    const { settings } = get();
    const forgotten = new Set(ids);

    if (ids.some(id => Object.hasOwn(settings.read, id))) {
      set({ settings: { ...settings, read: Object.fromEntries(Object.entries(settings.read).filter(([id]) => !forgotten.has(id))) } });
    }
  },
}));
