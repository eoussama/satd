import type { ISize } from "@satd/viewport";

import type { TPanel } from "../enums/panel.enum.ts";
import type { IPanelSettings, ISettings } from "../types/settings.type.ts";
import type { IViewOptions } from "../types/view.type.ts";

import { isObject } from "@eoussama/core";
import { PANEL_MAX_WIDTH, PANEL_MIN_WIDTH } from "../consts/panel.const.ts";
import { DEFAULT_SETTINGS, SETTINGS_VERSION } from "../consts/settings.const.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { EViewOption } from "../enums/view-option.enum.ts";
import { clampGridSize, isSameViewOptions } from "../view/options.helper.ts";
import { clampScreen, isSameSize } from "../view/screen.helper.ts";



/**
 * @description
 * Bring a width to one a panel can have: a whole number of pixels from PANEL_MIN_WIDTH to PANEL_MAX_WIDTH
 *
 * @param width - The width asked for, in CSS pixels
 * @returns The nearest width a panel can have
 */
export function clampPanelWidth(width: number): number {
  return Math.min(PANEL_MAX_WIDTH, Math.max(PANEL_MIN_WIDTH, Math.round(width)));
}

/**
 * @description
 * Read how a panel was left, taking the fallback for whatever is not what the format expects
 *
 * @param value - The value to read
 * @param fallback - How the panel is left when nothing says otherwise
 * @returns How the panel was left
 */
function readPanel(value: unknown, fallback: IPanelSettings): IPanelSettings {
  if (!isObject(value)) {
    return fallback;
  }

  return {
    width: typeof value.width === "number" && Number.isFinite(value.width) ? clampPanelWidth(value.width) : fallback.width,
    collapsed: typeof value.collapsed === "boolean" ? value.collapsed : fallback.collapsed,
  };
}

/**
 * @description
 * Read the target screen, taking the fallback unless both its width and its height are numbers
 *
 * @param value - The value to read
 * @param fallback - The screen when nothing says otherwise
 * @returns The screen, at a size a screen can have
 */
function readScreen(value: unknown, fallback: ISize): ISize {
  if (!isObject(value) || typeof value.width !== "number" || typeof value.height !== "number") {
    return fallback;
  }

  return Number.isFinite(value.width) && Number.isFinite(value.height) ? clampScreen({ width: value.width, height: value.height }) : fallback;
}

/**
 * @description
 * Read the view options, taking the fallback for whatever is not what the format expects
 *
 * @param value - The value to read
 * @param fallback - The options when nothing says otherwise
 * @returns The options
 */
function readViewOptions(value: unknown, fallback: IViewOptions): IViewOptions {
  if (!isObject(value)) {
    return fallback;
  }

  const { grid, rulers, snapping, gridSize } = value;

  return {
    [EViewOption.GRID]: typeof grid === "boolean" ? grid : fallback.grid,
    [EViewOption.RULERS]: typeof rulers === "boolean" ? rulers : fallback.rulers,
    [EViewOption.SNAPPING]: typeof snapping === "boolean" ? snapping : fallback.snapping,
    gridSize: typeof gridSize === "number" && Number.isFinite(gridSize) ? clampGridSize(gridSize) : fallback.gridSize,
  };
}

/**
 * @description
 * Read the settings from a value that is not trusted, such as what the browser kept.
 * Anything that is not settings in the version this build reads gives the default settings.
 * Within settings of that version each setting is read by itself: one that is missing or is not what the format expects
 * takes its default and leaves the others as they are, and whatever the format does not have is left out.
 *
 * @param value - The value to read
 * @returns The settings, whole and within their limits whatever the value was
 */
export function readSettings(value: unknown): ISettings {
  if (!isObject(value) || value.version !== SETTINGS_VERSION) {
    return DEFAULT_SETTINGS;
  }

  const panels = isObject(value.panels) ? value.panels : {};

  return {
    version: SETTINGS_VERSION,
    panels: {
      [EPanel.LAYERS]: readPanel(panels[EPanel.LAYERS], DEFAULT_SETTINGS.panels[EPanel.LAYERS]),
      [EPanel.PROPERTIES]: readPanel(panels[EPanel.PROPERTIES], DEFAULT_SETTINGS.panels[EPanel.PROPERTIES]),
    },
    screen: readScreen(value.screen, DEFAULT_SETTINGS.screen),
    view: readViewOptions(value.view, DEFAULT_SETTINGS.view),
  };
}

/**
 * @description
 * Change how a panel is left, keeping everything else in the settings
 *
 * @param settings - The settings to change
 * @param panel - The panel to change
 * @param change - What of the panel changes
 * @returns The settings with the panel changed, or the same settings when nothing of it differs
 */
function withPanel(settings: ISettings, panel: TPanel, change: Partial<IPanelSettings>): ISettings {
  const current = settings.panels[panel];
  const next = { ...current, ...change };

  if (next.width === current.width && next.collapsed === current.collapsed) {
    return settings;
  }

  return { ...settings, panels: { ...settings.panels, [panel]: next } };
}

/**
 * @description
 * Set how wide a panel is, within what a panel can be
 *
 * @param settings - The settings to change
 * @param panel - The panel to resize
 * @param width - The width asked for, in CSS pixels
 * @returns The settings with the panel at the nearest width it can have, or the same settings when it is already that wide
 */
export function resizePanel(settings: ISettings, panel: TPanel, width: number): ISettings {
  return withPanel(settings, panel, { width: clampPanelWidth(width) });
}

/**
 * @description
 * Collapse a panel that is open, or open one that is collapsed, at the width it had
 *
 * @param settings - The settings to change
 * @param panel - The panel to toggle
 * @returns The settings with the panel the other way
 */
export function togglePanel(settings: ISettings, panel: TPanel): ISettings {
  return withPanel(settings, panel, { collapsed: !settings.panels[panel].collapsed });
}

/**
 * @description
 * Keep a target screen in the settings, at a size a screen can have
 *
 * @param settings - The settings to change
 * @param screen - The size of the screen, in pixels
 * @returns The settings with the screen, or the same settings when they already have it
 */
export function keepScreen(settings: ISettings, screen: ISize): ISettings {
  const next = clampScreen(screen);

  return isSameSize(next, settings.screen) ? settings : { ...settings, screen: next };
}

/**
 * @description
 * Keep view options in the settings, with a grid of a size it can have
 *
 * @param settings - The settings to change
 * @param options - The view options
 * @returns The settings with the options, or the same settings when they already have them
 */
export function keepViewOptions(settings: ISettings, options: IViewOptions): ISettings {
  const next = { ...options, gridSize: clampGridSize(options.gridSize) };

  return isSameViewOptions(next, settings.view) ? settings : { ...settings, view: next };
}
