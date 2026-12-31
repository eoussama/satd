import type { TToolKind } from "../enums/tool-kind.enum.ts";
import type { IDrawHint } from "../types/tool.type.ts";

import { useSettingsStore } from "../../state/settings.state.ts";
import { formatCommandShortcut } from "../commands/keymap.helper.ts";
import { KINDS } from "../consts/kind.const.ts";
import { DRAW_TOOLS } from "../consts/tool.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EToolKind } from "../enums/tool-kind.enum.ts";
import { explainUnplaceable } from "../prefab/own.helper.ts";
import { getPutName, readPut } from "../prefab/pick.helper.ts";
import { getKeymap } from "../shortcuts/keymap.helper.ts";
import { getPlatform } from "../utils/platform.ts";
import { hasPicker } from "./picked.helper.ts";



/**
 * @description
 * Tell what the tool that is taken up does with a drag, a click and a key, each in a few words.
 * The key is the one that changes what a TextDraw shows, whichever that is by now, and what picks a sprite, a model or a prefab is the one that takes up its tool.
 * Of a prefab that cannot be put here, as into itself, it says that.
 *
 * @param kind - What it draws or puts on the canvas
 * @param shortcuts - The user's own shortcuts
 * @returns What to say of it
 */
export function describeDrawTool(kind: TToolKind, shortcuts = useSettingsStore.getState().settings.shortcuts): IDrawHint {
  const keymap = getKeymap(shortcuts);
  const key = formatCommandShortcut(keymap, ECommand.EDIT_CONTENT, getPlatform());
  const command = DRAW_TOOLS.find(tool => tool.kind === kind)?.command;
  const put = kind === EToolKind.PREFAB ? readPut() : null;
  const problem = put === null || typeof put === "string" ? null : explainUnplaceable(put.id);
  // What is ready-made is drawn as a box is.
  const drawn = kind === EToolKind.PREFAB ? typeof put === "string" ? getPutName(put) : null : KINDS[kind].title;
  const again = command === undefined || !hasPicker(kind) ? null : formatCommandShortcut(keymap, command, getPlatform());

  // On the tab of a prefab there may be no other one that can be put there.
  if (put !== null && problem !== null) {
    return { drag: `${getPutName(put)} cannot be put here`, click: `It ${problem.toLowerCase()}`, key: null, pick: null };
  }

  return {
    ...drawn === null
      ? { drag: `Click to put ${put === null ? "a prefab" : getPutName(put)} there`, click: "Drag to see it in its place first" }
      : { drag: `Drag to draw a ${drawn.toLowerCase()}`, click: "Click for the usual size" },
    key: key === null ? null : `${key} for the middle`,
    pick: again === null ? null : `${again} to pick another`,
  };
}
