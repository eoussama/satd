import type { TPanel } from "../enums/panel.enum.ts";
import type { IMenuChoice, IMenuNumbers, IMenuOption, IMenuSwitch, TMenuControl } from "../types/menu.type.ts";
import type { INumberLimits } from "../types/number.type.ts";
import type { ISelectOption } from "../types/props/select-property.props.type.ts";
import type { ICanvasSettings, IEditorSettings, IHudSettings } from "../types/settings.type.ts";
import type { IViewOptions } from "../types/view.type.ts";

import { CHAT_PAGE_MAX, CHAT_PAGE_MIN } from "@satd/hud";
import { getLanguage, t } from "@satd/language";
import { withAlpha } from "@satd/model";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { listBackgroundOptions, readBackgroundOption, withBackgroundOption } from "../background/option.helper.ts";
import { findCommand, runCommand } from "../commands/command.helper.ts";
import { HUD_CLIENT_OPTIONS, HUD_OFFERS } from "../consts/hud.const.ts";
import { SCOPE_OPTIONS } from "../consts/options.const.ts";
import { HALF_DEFAULT_SHARE, PANELS } from "../consts/panel.const.ts";
import { ALIGN_TARGET_OPTIONS, LANGUAGE_OPTIONS, RULER_UNIT_OPTIONS, THEME_OPTIONS, WHEEL_ACTION_OPTIONS } from "../consts/setting-options.const.ts";
import { CONFIRMATION_TITLES, SNAP_TARGET_TITLES } from "../consts/setting-titles.const.ts";
import { SNAP_THRESHOLD_MAX, SNAP_THRESHOLD_MIN, STEP_MAX, STEP_MIN } from "../consts/settings.const.ts";
import { TARGET_CHOICES } from "../consts/target.const.ts";
import { GRID_SIZE_MAX, GRID_SIZE_MIN, GRID_SIZES } from "../consts/view.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EMenuControl } from "../enums/menu-control.enum.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { EViewOption } from "../enums/view-option.enum.ts";
import { showHudPart } from "../hud/parts.helper.ts";
import { changeLanguage } from "../language/change.helper.ts";
import { askSheetKeys, showSheet } from "../panel/sheet.helper.ts";
import { formatNumber } from "../properties/number.helper.ts";
import { readOutlineReason } from "../view/mode.helper.ts";
import { formatScreen } from "../view/screen.helper.ts";
import { explainCommand } from "./reason.helper.ts";
import { beginSettingsTrial, readMenuSettings } from "./trial.helper.ts";
import { SCREEN_OFFERS, SCREEN_PARTS } from "./view.helper.ts";



/**
 * @description
 * What a setting is called and where it is. A setting is called what the settings dialog calls it.
 */
type TSettingInit = Pick<TMenuControl, "place" | "title" | "twin" | "words">;

/**
 * @description
 * Where the settings of the canvas are, and those of the editor
 */
const PLACES = { canvas: t("commandMenu.setting.settingsCanvas"), editor: t("commandMenu.setting.settingsEditor") } as const;

/**
 * @description
 * What a step of a nudge or a rounding is kept within
 */
const STEP_LIMITS: INumberLimits = { min: STEP_MIN, max: STEP_MAX };

/**
 * @description
 * Make the control of a setting that is on or off
 *
 * @param id - What tells the setting from the others: where it is kept
 * @param init - What it is called, and where it is
 * @param read - Reads whether it is on
 * @param write - Turns it on or off
 * @returns The control
 */
function toSwitch(id: string, init: TSettingInit, read: () => boolean, write: (isOn: boolean) => void): IMenuSwitch {
  return { id: `setting:${id}`, group: EMenuGroup.SETTINGS, ...init, kind: EMenuControl.SWITCH, read, write };
}

/**
 * @description
 * Make the control of a setting that is a number
 *
 * @param id - What tells the setting from the others: where it is kept
 * @param init - What it is called, where it is, and what is written after the number
 * @param limits - What the number is kept within
 * @param read - Reads the number
 * @param write - Sets the number
 * @returns The control
 */
function toNumber(id: string, init: Pick<IMenuNumbers, "offers" | "trial"> & TSettingInit & { readonly unit: string }, limits: INumberLimits, read: () => number, write: (value: number) => void): IMenuNumbers {
  const { unit, ...rest } = init;

  return {
    id: `setting:${id}`,
    group: EMenuGroup.SETTINGS,
    ...rest,
    kind: EMenuControl.NUMBERS,
    parts: [{ label: t("commandMenu.aNumber"), limits }],
    example: "8",
    read: () => [read()],
    write: ([value = read()]) => write(value),
    format: ([value = 0]) => unit === "%" ? `${formatNumber(value)}%` : unit === "px" ? `${formatNumber(value)} px` : t(unit === "line" ? "common.lines" : "common.units", { count: value }),
  };
}

/**
 * @description
 * Make the control of a setting that has one of a few values
 *
 * @param id - What tells the setting from the others: where it is kept
 * @param init - What it is called, and where it is
 * @param options - The values, as the settings offer them
 * @param read - Reads the value
 * @param write - Sets the value
 * @returns The control
 */
function toChoice<T extends number | string>(id: string, init: Pick<IMenuChoice, "trial"> & TSettingInit, options: ReadonlyArray<ISelectOption<T>>, read: () => T, write: (value: T) => void): IMenuChoice {
  const values: ReadonlyArray<IMenuOption> = options.map(({ value, label }) => ({ id: String(value), label, set: () => write(value), show: init.trial === undefined ? undefined : () => write(value) }));

  return { id: `setting:${id}`, group: EMenuGroup.SETTINGS, ...init, kind: EMenuControl.CHOICE, options: () => values, read: () => String(read()) };
}

/**
 * @description
 * Change how the canvas behaves, and keep it in the settings
 *
 * @param change - What to change
 */
function setCanvas(change: Partial<ICanvasSettings>): void {
  useSettingsStore.getState().setCanvas(change);
}

/**
 * @description
 * Change what the editor starts new things with, or what it asks, and keep it in the settings
 *
 * @param change - What to change
 */
function setEditor(change: Partial<IEditorSettings>): void {
  useSettingsStore.getState().setEditor(change);
}

/**
 * @description
 * Turn an option of the view on or off
 *
 * @param option - Which option
 * @param isOn - Whether it is to be on
 */
function setOption(option: typeof EViewOption.GRID | typeof EViewOption.RULERS | typeof EViewOption.GUIDES | typeof EViewOption.SNAPPING, isOn: boolean): void {
  if (useViewStore.getState().options[option] !== isOn) {
    useViewStore.getState().toggleOption(option);
  }
}

/**
 * @description
 * Make the control of how wide a panel is
 *
 * @param panel - Which panel
 * @returns The control
 */
function toPanelWidth(panel: TPanel): IMenuNumbers {
  const { width: title, widths } = PANELS[panel];

  return {
    ...toNumber(
      `panels.${panel}.width`,
      { title, words: t("commandMenu.resizeWiderNarrower"), unit: "px", trial: beginSettingsTrial },
      { min: widths.min, max: widths.max, integer: true },
      () => readMenuSettings().panels[panel].width,
      width => useSettingsStore.getState().resizePanel(panel, width),
    ),
    group: EMenuGroup.VIEW,
    // Whoever types width means that of what is selected, where something is.
    weight: -20,
    offers: [{ values: [widths.initial], hint: t("commandMenu.asItComes") }],
  };
}

/**
 * @description
 * What sets the options of the view, which the settings of the canvas list. The view menu has the same ones, some under a shorter name.
 */
export const VIEW_CONTROLS: Readonly<Record<keyof IViewOptions, TMenuControl>> = {
  grid: toSwitch("view.grid", { title: t("commandMenu.showTheGrid"), place: PLACES.canvas, twin: "view.grid" }, () => useViewStore.getState().options.grid, isOn => setOption(EViewOption.GRID, isOn)),
  gridSize: toNumber("view.gridSize", { title: t("commandMenu.setting.gridSize"), place: PLACES.canvas, words: t("commandMenu.cellsSpacingOfTheLines"), unit: "unit", offers: GRID_SIZES.map(size => ({ values: [size] })), trial: beginSettingsTrial }, { min: GRID_SIZE_MIN, max: GRID_SIZE_MAX, integer: true }, () => readMenuSettings().view.gridSize, size => useViewStore.getState().setGridSize(size)),
  rulers: toSwitch("view.rulers", { title: t("commandMenu.showTheRulers"), place: PLACES.canvas, twin: "view.rulers" }, () => useViewStore.getState().options.rulers, isOn => setOption(EViewOption.RULERS, isOn)),
  guides: toSwitch("view.guides", { title: t("commandMenu.showTheGuides"), place: PLACES.canvas, words: t("commandMenu.setting.guideLines"), twin: "view.guides" }, () => useViewStore.getState().options.guides, isOn => setOption(EViewOption.GUIDES, isOn)),
  snapping: toSwitch("view.snapping", { title: t("commandMenu.setting.snap"), place: PLACES.canvas, words: t("commandMenu.setting.magnetStick"), twin: "view.snapping" }, () => useViewStore.getState().options.snapping, isOn => setOption(EViewOption.SNAPPING, isOn)),
  outline: {
    id: "setting:view.outline",
    group: EMenuGroup.VIEW,
    title: t("commandMenu.setting.view"),
    place: t("commandMenu.setting.viewMenu"),
    words: t("commandMenu.gameViewOutlineViewWireframeMode"),
    kind: EMenuControl.CHOICE,
    problem: () => {
      const command = findCommand(ECommand.TOGGLE_OUTLINE);

      return command === null || command.isAvailable() ? null : explainCommand(command);
    },
    options: () => [[EViewMode.GAME, t("commandMenu.setting.game")], [EViewMode.OUTLINE, t("commandMenu.setting.outline")]].map(([id = "", label = ""]) => ({
      id,
      label,
      set: () => {
        if ((readOutlineReason() === null) !== (id === EViewMode.GAME)) {
          runCommand(ECommand.TOGGLE_OUTLINE);
        }
      },
    })),
    read: () => readOutlineReason() === null ? EViewMode.GAME : EViewMode.OUTLINE,
  },
};

/**
 * @description
 * What sets how the canvas behaves. Whoever adds a setting is told by the type checker that it is to be set from the command menu too.
 */
export const CANVAS_CONTROLS: Readonly<Record<keyof ICanvasSettings, ReadonlyArray<TMenuControl>>> = {
  snapThreshold: [toNumber("canvas.snapThreshold", { title: t("commandMenu.setting.snappingDistance"), place: PLACES.canvas, words: t("commandMenu.howNearThreshold"), unit: "px" }, { min: SNAP_THRESHOLD_MIN, max: SNAP_THRESHOLD_MAX, integer: true }, () => readMenuSettings().canvas.snapThreshold, snapThreshold => setCanvas({ snapThreshold }))],
  snapTargets: SNAP_TARGET_TITLES.map(([target, { label }]) => {
    const read = (): ICanvasSettings["snapTargets"] => readMenuSettings().canvas.snapTargets;

    return toSwitch(`canvas.snapTargets.${target}`, { title: label, place: PLACES.canvas }, () => read()[target], isOn => setCanvas({ snapTargets: { ...read(), [target]: isOn } }));
  }),
  nudge: [toNumber("canvas.nudge", { title: t("commandMenu.setting.nudge"), place: PLACES.canvas, words: t("commandMenu.arrowKeysStep"), unit: "unit" }, STEP_LIMITS, () => readMenuSettings().canvas.nudge, nudge => setCanvas({ nudge }))],
  bigNudge: [toNumber("canvas.bigNudge", { title: t("commandMenu.setting.bigNudge"), place: PLACES.canvas, words: t("commandMenu.arrowKeysWithShiftStep"), unit: "unit" }, STEP_LIMITS, () => readMenuSettings().canvas.bigNudge, bigNudge => setCanvas({ bigNudge }))],
  round: [toSwitch("canvas.round", { title: t("commandMenu.setting.roundPositions"), place: PLACES.canvas, words: t("commandMenu.wholeNumbersIntegersPixelPerfect") }, () => readMenuSettings().canvas.round, round => setCanvas({ round }))],
  roundStep: [toNumber("canvas.roundStep", { title: t("commandMenu.setting.roundingStep"), place: PLACES.canvas, words: t("commandMenu.setting.wholeNumbers"), unit: "unit" }, STEP_LIMITS, () => readMenuSettings().canvas.roundStep, roundStep => setCanvas({ roundStep }))],
  alignTo: [toChoice("canvas.alignTo", { title: t("commandMenu.setting.alignTo"), place: PLACES.canvas }, ALIGN_TARGET_OPTIONS, () => readMenuSettings().canvas.alignTo, alignTo => setCanvas({ alignTo }))],
  rulerUnit: [toChoice("canvas.rulerUnit", { title: t("commandMenu.setting.rulerUnits"), place: PLACES.canvas, words: t("commandMenu.setting.measurePixels"), trial: beginSettingsTrial }, RULER_UNIT_OPTIONS, () => readMenuSettings().canvas.rulerUnit, rulerUnit => setCanvas({ rulerUnit }))],
  wheel: [toChoice("canvas.wheel", { title: t("commandMenu.setting.mouseWheel"), place: PLACES.canvas, words: t("commandMenu.theWheelScrollPanZoom") }, WHEEL_ACTION_OPTIONS, () => readMenuSettings().canvas.wheel, wheel => setCanvas({ wheel }))],
};

/**
 * @description
 * What sets how new things start, what the panels show and what is asked first. Whoever adds a setting is told by the type checker
 * that it is to be set from the command menu too. The panel of the text is shown on a tab, and has no setting of its own in the dialog.
 */
export const EDITOR_CONTROLS: Readonly<Record<keyof IEditorSettings, ReadonlyArray<TMenuControl>>> = {
  language: [toChoice("editor.language", { title: t("language.language"), place: PLACES.editor, words: t("language.languageWords") }, LANGUAGE_OPTIONS, getLanguage, language => void changeLanguage(language))],
  theme: [toChoice("editor.theme", { title: t("commandMenu.setting.theme"), place: PLACES.editor, words: t("commandMenu.darkModeLightModeNightAppearanceLook"), trial: beginSettingsTrial }, THEME_OPTIONS, () => readMenuSettings().editor.theme, theme => setEditor({ theme }))],
  screen: [{
    id: "setting:editor.screen",
    group: EMenuGroup.SETTINGS,
    title: t("commandMenu.setting.targetScreen"),
    place: t("commandMenu.editorNewProjects", { editor: PLACES.editor }),
    words: t("commandMenu.defaultResolutionStartingResolution"),
    kind: EMenuControl.NUMBERS,
    parts: SCREEN_PARTS,
    example: "1366x768",
    offers: SCREEN_OFFERS,
    read: () => {
      const { width, height } = readMenuSettings().editor.screen;

      return [width, height];
    },
    write: ([width = 0, height = 0]) => setEditor({ screen: { width, height } }),
    format: ([width = 0, height = 0]) => formatScreen({ width, height }),
  }],
  server: [toChoice("editor.server", { title: t("commandMenu.setting.server"), place: t("commandMenu.editorNewProjects", { editor: PLACES.editor }), words: t("commandMenu.defaultServerOpenMpSampTarget") }, TARGET_CHOICES, () => readMenuSettings().editor.server, server => setEditor({ server }))],
  background: [
    // Whoever types a color or a background means that of the project at hand first, which has a row of the same name for each.
    { ...toChoice("editor.background", { title: t("commandMenu.setting.background"), place: t("commandMenu.editorNewProjects", { editor: PLACES.editor }), words: t("commandMenu.defaultBackgroundPictureBehindSceneSanAndreas") }, listBackgroundOptions(), () => readBackgroundOption(readMenuSettings().editor.background), option => setEditor({ background: withBackgroundOption(readMenuSettings().editor.background, option) })), weight: -60 },
    {
      id: "setting:editor.background-color",
      group: EMenuGroup.SETTINGS,
      title: t("commandMenu.backgroundColorOfNewProjects"),
      place: t("commandMenu.editorNewProjects", { editor: PLACES.editor }),
      words: t("commandMenu.defaultColorColorBehindTheTextdraws"),
      weight: -80,
      kind: EMenuControl.COLOR,
      read: () => readMenuSettings().editor.background.color,
      write: color => setEditor({ background: { kind: EBackground.COLOR, color: withAlpha(color, 255) } }),
    },
  ],
  scope: [toChoice("editor.scope", { title: t("commandMenu.setting.scope"), place: t("commandMenu.editorNewTextdraws", { editor: PLACES.editor }), words: t("commandMenu.defaultScopeGlobalPlayer") }, SCOPE_OPTIONS, () => readMenuSettings().editor.scope, scope => setEditor({ scope }))],
  showIgnored: [toSwitch("editor.showIgnored", { title: t("commandMenu.showWhatTheGameIgnores"), place: PLACES.editor, words: t("commandMenu.hiddenPropertiesUnused") }, () => readMenuSettings().editor.showIgnored, showIgnored => setEditor({ showIgnored }))],
  sheetTab: [toChoice("editor.sheetTab", { title: t("commandMenu.setting.textPanel"), place: t("commandMenu.setting.viewMenu"), words: t("commandMenu.setting.tab") }, [{ value: ESheetTab.TEXT, label: t("commandMenu.setting.text") }, { value: ESheetTab.PAWN, label: "Pawn" }], () => readMenuSettings().editor.sheetTab, (tab) => {
    showSheet(tab);
    askSheetKeys();
  })],
  confirmations: CONFIRMATION_TITLES.map(([confirmation, { label }]) => {
    const read = (): IEditorSettings["confirmations"] => readMenuSettings().editor.confirmations;

    return toSwitch(`editor.confirmations.${confirmation}`, { title: label, place: PLACES.editor, words: t("commandMenu.confirmQuestionWarning") }, () => read()[confirmation], isOn => setEditor({ confirmations: { ...read(), [confirmation]: isOn } }));
  }),
};

/**
 * @description
 * What sets what shows of the HUD of the game and of SA-MP over the screen. Whoever adds a setting is told by the type checker
 * that it is to be set from the command menu too. The view menu has the parts as well.
 */
export const HUD_CONTROLS: Readonly<Record<keyof IHudSettings, ReadonlyArray<TMenuControl>>> = {
  parts: HUD_OFFERS.map(({ part, title, words }) => toSwitch(`hud.parts.${part}`, { title, place: t("commandMenu.whatTheGameShows"), words: `hud, ${words}`, twin: `hud.${part}` }, () => readMenuSettings().hud.parts[part], isOn => showHudPart(part, isOn))),
  client: [toChoice("hud.client", { title: t("commandMenu.setting.hudClient"), place: t("commandMenu.whatTheGameShows"), words: t("commandMenu.clientVersionRadarMapHudscalefixStretched"), trial: beginSettingsTrial }, HUD_CLIENT_OPTIONS, () => readMenuSettings().hud.client, client => useSettingsStore.getState().setHud({ client }))],
  chatLines: [toNumber("hud.chatLines", { title: t("commandMenu.setting.chatLines"), place: t("commandMenu.whatTheGameShows"), words: t("commandMenu.pagesizePageSizeNumberOfLines"), unit: "line", trial: beginSettingsTrial }, { min: CHAT_PAGE_MIN, max: CHAT_PAGE_MAX, integer: true }, () => readMenuSettings().hud.chatLines, chatLines => useSettingsStore.getState().setHud({ chatLines }))],
  typing: [toSwitch("hud.typing", { title: t("commandMenu.setting.typingLine"), place: t("commandMenu.whatTheGameShows"), words: t("commandMenu.chatInputLineOneTypesIn") }, () => readMenuSettings().hud.typing, typing => useSettingsStore.getState().setHud({ typing }))],
};

/**
 * @description
 * What sets how much of the side panel the properties have, the layers having the rest, which is dragged otherwise. Both are open then.
 * Whether one of them is collapsed is what its command does.
 */
export const SHARE_CONTROL: TMenuControl = {
  ...toNumber(
    "halves.share",
    { title: t("commandMenu.heightOfTheProperties"), words: t("commandMenu.shareOfTheSidePanelHeightOf"), unit: "%", offers: [{ values: [100 * HALF_DEFAULT_SHARE], hint: t("commandMenu.asMuchAsTheLayers") }], trial: beginSettingsTrial },
    { min: 10, max: 90, integer: true },
    () => Math.round(100 * readMenuSettings().halves.share),
    percent => useSettingsStore.getState().setHalves({ share: percent / 100, collapsed: null }),
  ),
  group: EMenuGroup.VIEW,
  // As with the widths of the panels, whoever types height means that of what is selected.
  weight: -20,
};

/**
 * @description
 * What sets how wide each panel is, which is dragged otherwise. Whether one is open is what its command does.
 */
export const PANEL_CONTROLS: Readonly<Record<TPanel, TMenuControl>> = {
  [EPanel.SHEET]: toPanelWidth(EPanel.SHEET),
  [EPanel.SIDE]: toPanelWidth(EPanel.SIDE),
};
