import type { TCommand } from "../enums/command.enum.ts";
import type { TTextDrawKind } from "../enums/textdraw-kind.enum.ts";
import type { TPickedKind } from "../types/tool.type.ts";

import { ECommand } from "../enums/command.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";



/**
 * @description
 * The tools that draw, in the order the toolbox has them: the kind each draws, the command that takes it up, and what it is called there
 */
export const DRAW_TOOLS: ReadonlyArray<{ readonly kind: TTextDrawKind; readonly command: TCommand; readonly title: string }> = [
  { kind: ETextDrawKind.TEXT, command: ECommand.NEW_TEXTDRAW, title: "Text" },
  { kind: ETextDrawKind.BOX, command: ECommand.NEW_BOX, title: "Box" },
  { kind: ETextDrawKind.SPRITE, command: ECommand.NEW_SPRITE, title: "Sprite" },
  { kind: ETextDrawKind.PREVIEW, command: ECommand.NEW_PREVIEW, title: "Model" },
];

/**
 * @description
 * The kinds whose tool has a picker beside the toolbox, each with what the picker is called
 */
export const PICKER_TITLES: Readonly<Record<TPickedKind, string>> = {
  [ETextDrawKind.SPRITE]: "Pick a sprite",
  [ETextDrawKind.PREVIEW]: "Pick a model",
};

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
