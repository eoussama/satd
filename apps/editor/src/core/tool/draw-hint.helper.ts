import type { TTextDrawKind } from "../enums/textdraw-kind.enum.ts";
import type { IDrawHint } from "../types/tool.type.ts";

import { useSettingsStore } from "../../state/settings.state.ts";
import { formatCommandShortcut } from "../commands/keymap.helper.ts";
import { KINDS } from "../consts/kind.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { getKeymap } from "../shortcuts/keymap.helper.ts";
import { getPlatform } from "../utils/platform.ts";



/**
 * @description
 * Tell what the tool that is taken up does with a drag, a click and a key, each in a few words.
 * The key is the one that changes what a TextDraw shows, whichever that is by now.
 *
 * @param kind - The kind of TextDraw it draws
 * @param shortcuts - The user's own shortcuts
 * @returns What to say of it
 */
export function describeDrawTool(kind: TTextDrawKind, shortcuts = useSettingsStore.getState().settings.shortcuts): IDrawHint {
  const key = formatCommandShortcut(getKeymap(shortcuts), ECommand.EDIT_CONTENT, getPlatform());

  return {
    drag: `Drag to draw a ${KINDS[kind].title.toLowerCase()}`,
    click: "Click for the usual size",
    key: key === null ? null : `${key} for the middle`,
  };
}
