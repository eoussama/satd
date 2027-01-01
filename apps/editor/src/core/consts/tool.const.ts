import type { TCommand } from "../enums/command.enum.ts";
import type { TStageTool } from "../enums/stage-tool.enum.ts";
import type { TToolKind } from "../enums/tool-kind.enum.ts";
import type { TPickedKind } from "../types/tool.type.ts";

import { t } from "@satd/language";
import { ECommand } from "../enums/command.enum.ts";
import { EStageTool } from "../enums/stage-tool.enum.ts";
import { EToolKind } from "../enums/tool-kind.enum.ts";



/**
 * @description
 * The tools that draw or put something on the canvas, in the order the toolbox has them: what each does that with, the command that takes it up, and what it is called there
 */
export const DRAW_TOOLS: ReadonlyArray<{ readonly kind: TToolKind; readonly command: TCommand; readonly title: string }> = [
  { kind: EToolKind.TEXT, command: ECommand.NEW_TEXTDRAW, title: t("common.text") },
  { kind: EToolKind.BOX, command: ECommand.NEW_BOX, title: t("common.box") },
  { kind: EToolKind.SPRITE, command: ECommand.NEW_SPRITE, title: t("common.sprite") },
  { kind: EToolKind.PREVIEW, command: ECommand.NEW_PREVIEW, title: t("common.model") },
  { kind: EToolKind.PREFAB, command: ECommand.NEW_PREFAB, title: t("common.prefab") },
];

/**
 * @description
 * The tools that draw nothing, in the order the toolbox has them, after what selects and the hand: the command that takes each up, and what it is called there
 */
export const STAGE_TOOLS: ReadonlyArray<{ readonly tool: TStageTool; readonly command: TCommand; readonly title: string }> = [
  { tool: EStageTool.ZOOM, command: ECommand.ZOOM_TOOL, title: t("common.zoom") },
  { tool: EStageTool.COLOR, command: ECommand.COLOR_TOOL, title: t("common.colorPicker") },
];

/**
 * @description
 * What a screen reader is told as a tool that draws nothing is put down, tool by tool
 */
export const STAGE_TOOL_ENDS: Readonly<Record<TStageTool, string>> = {
  [EStageTool.ZOOM]: t("tool.zoomingIsOff"),
  [EStageTool.COLOR]: t("tool.pickingAColorIsOff"),
};

/**
 * @description
 * The kinds whose tool has a picker beside the toolbox, each with what the picker is called
 */
export const PICKER_TITLES: Readonly<Record<TPickedKind, string>> = {
  [EToolKind.SPRITE]: t("common.pickASprite"),
  [EToolKind.PREVIEW]: t("common.pickAModel"),
  [EToolKind.PREFAB]: t("common.prefabsTitle"),
};

/**
 * @description
 * The cursor of the stage while a tool is taken up that draws or puts something there, or takes a color, as CSS names it
 */
export const DRAW_CURSOR = "crosshair";

/**
 * @description
 * The cursors of the stage while the tool that zooms is taken up, as CSS names them: for a click as it is, and for one with Alt held
 */
export const ZOOM_CURSORS = { in: "zoom-in", out: "zoom-out" } as const;

/**
 * @description
 * How far the pointer moves with a tool pressed before it carries the tool, in pixels
 */
export const CARRY_THRESHOLD = 6;

/**
 * @description
 * How far what says what is carried is from the pointer, in pixels. A finger covers what is under it, which has it over the finger.
 */
export const GHOST_OFFSETS = { pointer: { x: 12, y: 10 }, finger: { x: 12, y: -52 } } as const;
