import type { TResult } from "@eoussama/core";
import type { TOverrides } from "@satd/keymap";
import type { ISize } from "@satd/viewport";

import type { TPanel } from "../enums/panel.enum.ts";
import type { IBackground } from "../types/background.type.ts";
import type { IPanelWidths } from "../types/panel.type.ts";
import type { ICanvasSettings, IEditorSettings, IHalvesSettings, IHudSettings, IPanelSettings, ISettings } from "../types/settings.type.ts";
import type { IViewOptions } from "../types/view.type.ts";

import { isObject, tryCatchSync } from "@eoussama/core";
import { clampChatPage, EHudClient, EHudPart } from "@satd/hud";
import { isSameShortcut, parseOverrides, serializeOverrides } from "@satd/keymap";
import { isLanguage, t } from "@satd/language";
import { EScope } from "@satd/model";
import { EPawnTarget } from "@satd/pawn";
import { findScene } from "../background/scene.helper.ts";
import { PANELS, SIDE_PANEL_WIDTHS } from "../consts/panel.const.ts";
import { DEFAULT_SETTINGS, SETTINGS_VERSION, SNAP_THRESHOLD_MAX, SNAP_THRESHOLD_MIN, STEP_MAX, STEP_MIN } from "../consts/settings.const.ts";
import { MADE_NEWER } from "../consts/version.const.ts";
import { EAlignTarget } from "../enums/align-target.enum.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EConfirmation } from "../enums/confirmation.enum.ts";
import { EHalf } from "../enums/half.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { ERulerUnit } from "../enums/ruler-unit.enum.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { ESnapTarget } from "../enums/snap-target.enum.ts";
import { ETheme } from "../enums/theme.enum.ts";
import { EViewOption } from "../enums/view-option.enum.ts";
import { EWheelAction } from "../enums/wheel-action.enum.ts";
import { isNewer } from "../utils/version.ts";
import { readBackground } from "../view/background.helper.ts";
import { clampGridSize, isSameViewOptions } from "../view/options.helper.ts";
import { clampScreen } from "../view/screen.helper.ts";



/**
 * @description
 * What is said of a text no settings are read from
 */
const NO_SETTINGS = t("settings.thereAreNoSatdSettingsInIt");

/**
 * @description
 * Bring a width to one a panel can have: a whole number of pixels from its narrowest to its widest
 *
 * @param width - The width asked for, in CSS pixels
 * @param widths - How wide the panel can be, which is as wide as the side panel can unless given
 * @returns The nearest width a panel can have
 */
export function clampPanelWidth(width: number, widths: IPanelWidths = SIDE_PANEL_WIDTHS): number {
  return Math.min(widths.max, Math.max(widths.min, Math.round(width)));
}

/**
 * @description
 * Bring a distance to one things can snap from: a whole number of pixels from SNAP_THRESHOLD_MIN to SNAP_THRESHOLD_MAX
 *
 * @param threshold - The distance asked for, in CSS pixels
 * @returns The nearest distance things can snap from, which is the least when the one asked for is not a number
 */
export function clampSnapThreshold(threshold: number): number {
  return Number.isNaN(threshold) ? SNAP_THRESHOLD_MIN : Math.min(SNAP_THRESHOLD_MAX, Math.max(SNAP_THRESHOLD_MIN, Math.round(threshold)));
}

/**
 * @description
 * Bring a step to one a nudge or a rounding can have: hundredths of a canvas unit, from STEP_MIN to STEP_MAX
 *
 * @param step - The step asked for, in canvas units
 * @returns The nearest step there can be, which is the smallest when the one asked for is not a number
 */
export function clampStep(step: number): number {
  return Number.isNaN(step) ? STEP_MIN : Math.min(STEP_MAX, Math.max(STEP_MIN, Math.round(step * 100) / 100));
}

/**
 * @description
 * Bring how much of the side panel the properties have to a share there can be, from nothing to all of it,
 * in steps far below a pixel, which leave a number that can be read
 *
 * @param share - The share asked for
 * @returns The nearest one there can be, which is none of it when the one asked for is not a number
 */
export function clampShare(share: number): number {
  return Number.isNaN(share) ? 0 : Math.min(1, Math.max(0, Math.round(share * 10_000) / 10_000));
}

/**
 * @description
 * Check if two values are written the same way by JSON, which tells whether two settings differ in anything
 *
 * @param first - A value JSON can write
 * @param second - Another value JSON can write
 * @returns True if nothing of them differs, false otherwise
 */
function isSame(first: unknown, second: unknown): boolean {
  return JSON.stringify(first) === JSON.stringify(second);
}

/**
 * @description
 * Read a value that is either on or off, taking the fallback for anything else
 *
 * @param value - The value to read
 * @param fallback - What it is when nothing says otherwise
 * @returns The value, or the fallback
 */
function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

/**
 * @description
 * Read a number through what brings it within its limits, taking the fallback for anything that is not a finite number
 *
 * @param value - The value to read
 * @param clamp - Brings a number within the limits of the setting
 * @param fallback - What it is when nothing says otherwise
 * @returns The number within its limits, or the fallback
 */
function readNumber(value: unknown, clamp: (value: number) => number, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? clamp(value) : fallback;
}

/**
 * @description
 * Read one of the values of an enum, taking the fallback for anything the enum does not have
 *
 * @param values - The enum the value has to be one of
 * @param value - The value to read
 * @param fallback - What it is when nothing says otherwise
 * @returns The value, or the fallback
 */
function readValueOf<T extends string | number>(values: Readonly<Record<string, T>>, value: unknown, fallback: T): T {
  return Object.values(values).find(item => item === value) ?? fallback;
}

/**
 * @description
 * Read values that are each on or off, one for each value of an enum, each by itself
 *
 * @param keys - The enum whose values name them
 * @param value - The value to read
 * @param fallback - What they are when nothing says otherwise
 * @returns Each of them, the fallback standing in for those that are missing or are not what the format expects
 */
function readFlags<T extends string>(keys: Readonly<Record<string, T>>, value: unknown, fallback: Readonly<Record<T, boolean>>): Readonly<Record<T, boolean>> {
  const flags = isObject(value) ? value : {};

  return Object.fromEntries(Object.values(keys).map(key => [key, readBoolean(flags[key], fallback[key])])) as Record<T, boolean>;
}

/**
 * @description
 * Read how a panel was left, taking the fallback for whatever is not what the format expects
 *
 * @param value - The value to read
 * @param panel - The panel
 * @returns How the panel was left
 */
function readPanel(value: unknown, panel: TPanel): IPanelSettings {
  const fallback = DEFAULT_SETTINGS.panels[panel];

  if (!isObject(value)) {
    return fallback;
  }

  return {
    width: typeof value.width === "number" && Number.isFinite(value.width) ? clampPanelWidth(value.width, PANELS[panel].widths) : fallback.width,
    collapsed: typeof value.collapsed === "boolean" ? value.collapsed : fallback.collapsed,
  };
}

/**
 * @description
 * Read how the halves of the side panel share it, taking the fallback for whatever is not what the format expects
 *
 * @param value - The value to read
 * @param fallback - How they share it when nothing says otherwise
 * @returns How they share it
 */
function readHalves(value: unknown, fallback: IHalvesSettings): IHalvesSettings {
  const halves = isObject(value) ? value : {};

  return {
    share: readNumber(halves.share, clampShare, fallback.share),
    collapsed: Object.values(EHalf).find(half => half === halves.collapsed) ?? null,
  };
}

/**
 * @description
 * Read how the side panel was left. An older build had the layers and the properties in a panel each, one at either side of the stage, and settings it kept
 * say how each of those was left: the side panel is then as wide as the properties were, has the one collapsed that was closed, and is closed if both were.
 *
 * @param panels - The panels as they were kept
 * @param halves - How the halves of the side panel share it, as that was kept
 * @returns How the panel was left, and how its halves share it
 */
function readSide(panels: Readonly<Record<string, unknown>>, halves: unknown): { readonly side: IPanelSettings; readonly halves: IHalvesSettings } {
  if (isObject(panels[EPanel.SIDE])) {
    return { side: readPanel(panels[EPanel.SIDE], EPanel.SIDE), halves: readHalves(halves, DEFAULT_SETTINGS.halves) };
  }

  const { properties } = panels;
  const closed = Object.values(EHalf).filter((half) => {
    const left = panels[half];

    return isObject(left) && left.collapsed === true;
  });

  return {
    side: readPanel({ width: isObject(properties) ? properties.width : null, collapsed: closed.length > 1 }, EPanel.SIDE),
    halves: { ...DEFAULT_SETTINGS.halves, collapsed: closed.length === 1 ? closed[0] ?? null : null },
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
 * Read what lies behind the TextDraws of a new project. Where that is a picture of San Andreas this version of the editor does not have, it is black:
 * a project keeps the name of one, and new ones are not to begin with a picture that is missing.
 *
 * @param value - The value to read
 * @param fallback - What to take when the value does not say what a screen can show
 * @returns What lies there
 */
function readNewBackground(value: unknown, fallback: IBackground): IBackground {
  const background = readBackground(value) ?? fallback;
  const { color, scene } = background;

  return scene !== undefined && findScene(scene) === null ? { kind: EBackground.BLACK, color } : background;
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

  const { grid, rulers, guides, snapping, outline, gridSize } = value;

  return {
    [EViewOption.GRID]: typeof grid === "boolean" ? grid : fallback.grid,
    [EViewOption.RULERS]: typeof rulers === "boolean" ? rulers : fallback.rulers,
    [EViewOption.GUIDES]: typeof guides === "boolean" ? guides : fallback.guides,
    [EViewOption.SNAPPING]: typeof snapping === "boolean" ? snapping : fallback.snapping,
    [EViewOption.OUTLINE]: typeof outline === "boolean" ? outline : fallback.outline,
    gridSize: typeof gridSize === "number" && Number.isFinite(gridSize) ? clampGridSize(gridSize) : fallback.gridSize,
  };
}

/**
 * @description
 * Read how the canvas behaves, taking the fallback for whatever is not what the format expects
 *
 * @param value - The value to read
 * @param fallback - How the canvas behaves when nothing says otherwise
 * @returns How the canvas behaves, each number within its limits
 */
function readCanvas(value: unknown, fallback: ICanvasSettings): ICanvasSettings {
  if (!isObject(value)) {
    return fallback;
  }

  return {
    snapThreshold: readNumber(value.snapThreshold, clampSnapThreshold, fallback.snapThreshold),
    snapTargets: readFlags(ESnapTarget, value.snapTargets, fallback.snapTargets),
    nudge: readNumber(value.nudge, clampStep, fallback.nudge),
    bigNudge: readNumber(value.bigNudge, clampStep, fallback.bigNudge),
    round: readBoolean(value.round, fallback.round),
    roundStep: readNumber(value.roundStep, clampStep, fallback.roundStep),
    alignTo: readValueOf(EAlignTarget, value.alignTo, fallback.alignTo),
    rulerUnit: readValueOf(ERulerUnit, value.rulerUnit, fallback.rulerUnit),
    wheel: readValueOf(EWheelAction, value.wheel, fallback.wheel),
  };
}

/**
 * @description
 * Read what the editor looks like, what it starts new things with, what its panels show and what it asks, taking the fallback for whatever is not what the format expects
 *
 * @param value - The value to read
 * @param fallback - What the editor does when nothing says otherwise
 * @returns What the editor looks like, what it starts new things with, what its panels show, and what it asks
 */
function readEditor(value: unknown, fallback: IEditorSettings): IEditorSettings {
  if (!isObject(value)) {
    return fallback;
  }

  return {
    language: isLanguage(value.language) ? value.language : value.language === null ? null : fallback.language,
    theme: readValueOf(ETheme, value.theme, fallback.theme),
    screen: readScreen(value.screen, fallback.screen),
    server: readValueOf(EPawnTarget, value.server, fallback.server),
    background: readNewBackground(value.background, fallback.background),
    scope: readValueOf(EScope, value.scope, fallback.scope),
    showIgnored: readBoolean(value.showIgnored, fallback.showIgnored),
    sheetTab: readValueOf(ESheetTab, value.sheetTab, fallback.sheetTab),
    confirmations: readFlags(EConfirmation, value.confirmations, fallback.confirmations),
  };
}

/**
 * @description
 * Read what shows of the HUD and of SA-MP, taking the fallback for whatever is not what the format expects
 *
 * @param value - The value to read
 * @param fallback - What shows when nothing says otherwise
 * @returns What shows, and how
 */
function readHud(value: unknown, fallback: IHudSettings): IHudSettings {
  if (!isObject(value)) {
    return fallback;
  }

  return {
    parts: readFlags(EHudPart, value.parts, fallback.parts),
    client: readValueOf(EHudClient, value.client, fallback.client),
    chatLines: readNumber(value.chatLines, clampChatPage, fallback.chatLines),
    typing: readBoolean(value.typing, fallback.typing),
  };
}

/**
 * @description
 * Read the user's own shortcuts from what the keymap package saves them as.
 * The package reads them from text alone, so the part of the settings that is theirs is written out again for it.
 * A shortcut a command has more than once is kept once.
 *
 * @param value - The value to read
 * @returns The shortcuts, or an error that lists everything wrong with them
 */
function readShortcuts(value: unknown): TResult<Error, TOverrides> {
  const [error, overrides] = parseOverrides(JSON.stringify(value ?? null));

  if (error !== null) {
    return [error, null];
  }

  // The keymap package reads a shortcut written twice under a command as two, where nothing it then does to the list keeps both.
  // A command is listed with each of its shortcuts once, so each is kept once here, where it first was.
  return [null, Object.fromEntries(Object.entries(overrides).map(([command, shortcuts]) => {
    return [command, shortcuts.filter((shortcut, index) => shortcuts.findIndex(other => isSameShortcut(other, shortcut)) === index)];
  }))];
}

/**
 * @description
 * Read the settings from a value that is not trusted, such as what the browser kept.
 * Anything that is not settings in the version this build reads gives the default settings.
 * Within settings of that version each setting is read by itself: one that is missing or is not what the format expects
 * takes its default and leaves the others as they are, and whatever the format does not have is left out.
 * The shortcuts are the keymap package's to read: if it finds anything wrong with them, every command keeps its defaults.
 *
 * @param value - The value to read
 * @returns The settings, whole and within their limits whatever the value was
 */
export function readSettings(value: unknown): ISettings {
  if (!isObject(value) || value.version !== SETTINGS_VERSION) {
    return DEFAULT_SETTINGS;
  }

  const panels = isObject(value.panels) ? value.panels : {};
  const { side, halves } = readSide(panels, value.halves);
  const [, shortcuts] = readShortcuts(value.shortcuts);

  return {
    version: SETTINGS_VERSION,
    panels: {
      [EPanel.SHEET]: readPanel(panels[EPanel.SHEET], EPanel.SHEET),
      [EPanel.SIDE]: side,
    },
    halves,
    view: readViewOptions(value.view, DEFAULT_SETTINGS.view),
    canvas: readCanvas(value.canvas, DEFAULT_SETTINGS.canvas),
    editor: readEditor(value.editor, DEFAULT_SETTINGS.editor),
    hud: readHud(value.hud, DEFAULT_SETTINGS.hud),
    shortcuts: shortcuts ?? DEFAULT_SETTINGS.shortcuts,
  };
}

/**
 * @description
 * Make of the settings the plain value they are kept and exported as, which JSON writes as it is.
 * The shortcuts are in it the way the keymap package saves them, each as its text, such as "mod+shift+z".
 *
 * @param settings - The settings to keep
 * @returns The value to write, which readSettings reads back as the same settings
 */
export function toSettingsRecord(settings: ISettings): unknown {
  return { ...settings, shortcuts: JSON.parse(serializeOverrides(settings.shortcuts)) as unknown };
}

/**
 * @description
 * Write the settings as the JSON text of the file they are exported to, indented by two spaces
 *
 * @param settings - The settings to write
 * @returns The JSON text of the settings
 */
export function serializeSettings(settings: ISettings): string {
  return JSON.stringify(toSettingsRecord(settings), null, 2);
}

/**
 * @description
 * The parts settings are made of, which a file of settings has each of. What shows of the HUD and how the side panel is shared came later:
 * a file an older build wrote says nothing of them, and is taken all the same.
 */
const SECTIONS = ["panels", "view", "canvas", "editor", "shortcuts"] as const satisfies ReadonlyArray<keyof ISettings>;

/**
 * @description
 * Read the settings from the JSON text of a file someone hands the editor. The text is not trusted.
 * It has to be JSON, settings in the version this build reads with each of their parts, and its shortcuts ones
 * the keymap package reads: a file that is none of these is refused, with what is wrong with it, and changes nothing.
 * So is a file of something else that has a version too, such as a project, which would otherwise
 * put every setting back to its default. Within each part a setting is read the way readSettings reads it,
 * by itself and within its limits.
 *
 * @param text - The JSON text to read
 * @returns The settings, or an error that says why the text is not settings
 */
export function parseSettings(text: string): TResult<Error, ISettings> {
  const [error, value] = tryCatchSync<Error, unknown>(() => JSON.parse(text));

  if (error !== null || !isObject(value)) {
    return [new Error(NO_SETTINGS), null];
  }

  if (value.version !== SETTINGS_VERSION) {
    return [new Error(SECTIONS.some(section => section in value) && isNewer(value.version, SETTINGS_VERSION) ? MADE_NEWER : NO_SETTINGS), null];
  }

  if (SECTIONS.some(section => !isObject(value[section]))) {
    return [new Error(NO_SETTINGS), null];
  }

  const [problem] = readShortcuts(value.shortcuts);

  return problem === null ? [null, readSettings(value)] : [problem, null];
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
  return withPanel(settings, panel, { width: clampPanelWidth(width, PANELS[panel].widths) });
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
 * Tell the settings as the user left them, with the side panel open where it only gives way to the text in this window
 *
 * @param settings - The settings as they are in this window
 * @param displaced - Whether the side panel gives way in it
 * @returns The settings to keep, or the same settings where it does not
 */
export function toLeftSettings(settings: ISettings, displaced: boolean): ISettings {
  return displaced ? setSideCollapsed(settings, false) : settings;
}

/**
 * @description
 * Close the side panel or open it, keeping everything else in the settings
 *
 * @param settings - The settings to change
 * @param collapsed - Whether it is to be closed
 * @returns The settings with it so, or the same settings when it is already
 */
export function setSideCollapsed(settings: ISettings, collapsed: boolean): ISettings {
  return withPanel(settings, EPanel.SIDE, { collapsed });
}

/**
 * @description
 * Change how the halves of the side panel share it, keeping everything else in the settings
 *
 * @param settings - The settings to change
 * @param change - What of it changes
 * @returns The settings with that changed, or the same settings when nothing of it differs
 */
export function changeHalves(settings: ISettings, change: Partial<IHalvesSettings>): ISettings {
  const asked = { ...settings.halves, ...change };
  const next: IHalvesSettings = { ...asked, share: clampShare(asked.share) };

  return isSame(next, settings.halves) ? settings : { ...settings, halves: next };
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

/**
 * @description
 * Change how the canvas behaves, keeping everything else in the settings. Each number is brought within its limits.
 *
 * @param settings - The settings to change
 * @param change - What of the canvas changes
 * @returns The settings with the canvas changed, or the same settings when nothing of it differs
 */
export function changeCanvas(settings: ISettings, change: Partial<ICanvasSettings>): ISettings {
  const asked = { ...settings.canvas, ...change };
  const next: ICanvasSettings = {
    ...asked,
    snapThreshold: clampSnapThreshold(asked.snapThreshold),
    nudge: clampStep(asked.nudge),
    bigNudge: clampStep(asked.bigNudge),
    roundStep: clampStep(asked.roundStep),
  };

  return isSame(next, settings.canvas) ? settings : { ...settings, canvas: next };
}

/**
 * @description
 * Change what the editor looks like, what it starts new things with, what its panels show or what it asks, keeping everything else in the settings.
 * The screen is brought to a size a screen can have.
 *
 * @param settings - The settings to change
 * @param change - What of the editor changes
 * @returns The settings with the editor changed, or the same settings when nothing of it differs
 */
export function changeEditor(settings: ISettings, change: Partial<IEditorSettings>): ISettings {
  const asked = { ...settings.editor, ...change };
  const next: IEditorSettings = { ...asked, screen: clampScreen(asked.screen) };

  return isSame(next, settings.editor) ? settings : { ...settings, editor: next };
}

/**
 * @description
 * Change what shows of the HUD and of SA-MP, keeping everything else in the settings. A chat of a number of lines it cannot have
 * is brought to the nearest one it can.
 *
 * @param settings - The settings to change
 * @param change - What of it changes
 * @returns The settings with that changed, or the same settings when nothing of it differs
 */
export function changeHud(settings: ISettings, change: Partial<IHudSettings>): ISettings {
  const asked = { ...settings.hud, ...change };
  const next: IHudSettings = { ...asked, chatLines: clampChatPage(asked.chatLines) };

  return isSame(next, settings.hud) ? settings : { ...settings, hud: next };
}

/**
 * @description
 * Take the user's own shortcuts as the ones of the settings, keeping everything else
 *
 * @param settings - The settings to change
 * @param shortcuts - The user's own shortcuts
 * @returns The settings with the shortcuts, or the same settings when they are the ones they have
 */
export function changeShortcuts(settings: ISettings, shortcuts: TOverrides): ISettings {
  return shortcuts === settings.shortcuts ? settings : { ...settings, shortcuts };
}
