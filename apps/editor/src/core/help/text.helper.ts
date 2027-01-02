import type { THelpKey, TTextKey } from "@satd/language";
import type { TCommand } from "../enums/command.enum.ts";
import type { IHelpPiece } from "../types/help.type.ts";

import { formatWhole, t, tHelp } from "@satd/language";
import { MAX_GLOBAL_TEXTDRAWS, MAX_PLAYER_TEXTDRAWS } from "@satd/model";
import { useSettingsStore } from "../../state/settings.state.ts";
import { findCommand } from "../commands/command.helper.ts";
import { formatCommandShortcut } from "../commands/keymap.helper.ts";
import { getKeymap } from "../shortcuts/keymap.helper.ts";
import { getPlatform } from "../utils/platform.ts";



/**
 * @description
 * What stands for something else in a text of the help: `[[common.box]]` for what the editor calls it, `[[!edit.group]]` for the shortcut of a command,
 * and what is between backticks for code. So a button is called in the help what it is called on the screen, in every language, and a shortcut is the one that is set.
 */
const PIECES = /\[\[(!?)([^!\]][^\]]*)\]\]|`([^`]+)`/g;

/**
 * @description
 * What is put into the gaps of the texts of the help
 */
const VALUES = { global: formatWhole(MAX_GLOBAL_TEXTDRAWS), player: formatWhole(MAX_PLAYER_TEXTDRAWS) };

/**
 * @description
 * Take a text of the help apart
 *
 * @param key - What the text goes by
 * @returns Its pieces, in their order
 */
export function readPieces(key: THelpKey): ReadonlyArray<IHelpPiece> {
  const text = tHelp(key, VALUES);
  const pieces: Array<IHelpPiece> = [];
  let from = 0;

  for (const { 0: whole, 1: isKeys, 2: name, 3: code, index } of text.matchAll(PIECES)) {
    pieces.push({ at: from, kind: "words", value: text.slice(from, index) }, code === undefined ? { at: index, kind: isKeys === "!" ? "keys" : "label", value: name ?? "" } : { at: index, kind: "code", value: code });
    from = index + whole.length;
  }

  return [...pieces, { at: from, kind: "words" as const, value: text.slice(from) }].filter(({ value }) => value !== "");
}

/**
 * @description
 * Say what a piece of a text stands for
 *
 * @param piece - The piece
 * @returns What is read there. A command without a shortcut is called what the menu calls it.
 */
export function sayPiece(piece: IHelpPiece): string {
  const { kind, value } = piece;

  if (kind === "label") {
    return t(value as TTextKey);
  }

  return kind === "keys" ? formatCommandShortcut(getKeymap(useSettingsStore.getState().settings.shortcuts), value, getPlatform()) ?? findCommand(value as TCommand)?.title ?? "" : value;
}

/**
 * @description
 * Say a text of the help as plain words, for a search
 *
 * @param key - What the text goes by
 * @returns The words
 */
export function sayPlain(key: THelpKey): string {
  return readPieces(key).map(sayPiece).join("");
}
