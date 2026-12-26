import type { TTextDrawKind } from "../enums/textdraw-kind.enum.ts";
import type { IDrawHint } from "../types/tool.type.ts";

import { useSettingsStore } from "../../state/settings.state.ts";
import { formatCommandShortcut } from "../commands/keymap.helper.ts";
import { KINDS } from "../consts/kind.const.ts";
import { DRAW_TOOLS } from "../consts/tool.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { getKeymap } from "../shortcuts/keymap.helper.ts";
import { getPlatform } from "../utils/platform.ts";
import { hasPicker } from "./picked.helper.ts";



/**
 * @description
 * Tell what the tool that is taken up does with a drag, a click and a key, each in a few words.
 * The key is the one that changes what a TextDraw shows, whichever that is by now, and what picks a sprite or a model is the one that takes up its tool.
 *
 * @param kind - The kind of TextDraw it draws
 * @param shortcuts - The user's own shortcuts
 * @returns What to say of it
 */
export function describeDrawTool(kind: TTextDrawKind, shortcuts = useSettingsStore.getState().settings.shortcuts): IDrawHint {
  const keymap = getKeymap(shortcuts);
  const key = formatCommandShortcut(keymap, ECommand.EDIT_CONTENT, getPlatform());
  const command = DRAW_TOOLS.find(tool => tool.kind === kind)?.command;
  const again = command === undefined || !hasPicker(kind) ? null : formatCommandShortcut(keymap, command, getPlatform());

  return {
    drag: `Drag to draw a ${KINDS[kind].title.toLowerCase()}`,
    click: "Click for the usual size",
    key: key === null ? null : `${key} for the middle`,
    pick: again === null ? null : `${again} to pick another`,
  };
}
