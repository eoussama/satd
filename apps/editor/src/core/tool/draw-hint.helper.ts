import type { TToolKind } from "../enums/tool-kind.enum.ts";
import type { IDrawHint } from "../types/tool.type.ts";

import { t } from "@satd/language";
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
    return { drag: t("tool.putnameCannotBePutHere", { putName: getPutName(put) }), click: problem, key: null, pick: null };
  }

  return {
    ...drawn === null
      ? { drag: t("tool.clickToPutNameThere", { name: put === null ? t("tool.aPrefab") : getPutName(put) }), click: t("tool.dragToSeeItInItsPlace") }
      : { drag: t("tool.dragToDrawADrawn", { drawn }), click: t("tool.clickForTheUsualSize") },
    key: key === null ? null : t("tool.keyForTheMiddle", { key }),
    pick: again === null ? null : t("tool.againToPickAnother", { again }),
  };
}
