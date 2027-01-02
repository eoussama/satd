import type { IHelpEntry } from "../types/help.type.ts";

import { HELP_ENTRIES } from "../consts/help-entry.const.ts";
import { HELP_PAGES } from "../consts/help.const.ts";
import { EHelpBlock } from "../enums/help-block.enum.ts";
import { sayPlain } from "./text.helper.ts";



/**
 * @description
 * Write a text the way it is searched: in small letters and without the marks over them
 *
 * @param text - The text
 * @returns The same to search in
 */
function toPlain(text: string): string {
  return text.normalize("NFD").replaceAll(/\p{M}/gu, "").toLocaleLowerCase();
}

/**
 * @description
 * List everything something says
 *
 * @param entry - The entry
 * @returns Its words, code included
 */
function readWords(entry: IHelpEntry): string {
  const said = (HELP_PAGES[entry.id] ?? []).flatMap(({ title, blocks }) => [
    ...title === null ? [] : [sayPlain(title)],
    ...blocks.flatMap((block) => {
      if (block.kind === EHelpBlock.LIST) {
        return block.items.map(sayPlain);
      }

      return block.kind === EHelpBlock.SAY || block.kind === EHelpBlock.NOTE ? [sayPlain(block.text)] : block.kind === EHelpBlock.CODE ? [block.code] : [];
    }),
  ]);

  return toPlain(said.join(" "));
}

/**
 * @description
 * What everything says, written once it is searched for the first time
 */
let written: ReadonlyMap<string, string> | null = null;

/**
 * @description
 * Find what the help has to say of something: every word of it has to be in there. What is called so comes first.
 *
 * @param query - What is searched for
 * @returns What was found
 */
export function findHelp(query: string): ReadonlyArray<IHelpEntry> {
  const words = toPlain(query).split(/\s+/).filter(word => word !== "");

  written ??= new Map(HELP_ENTRIES.map(entry => [entry.id, readWords(entry)]));

  const isCalled = ({ title }: IHelpEntry): boolean => words.every(word => toPlain(title).includes(word));
  const found = HELP_ENTRIES.filter(({ id, title }) => words.every(word => `${toPlain(title)} ${written?.get(id) ?? ""}`.includes(word)));

  return [...found.filter(isCalled), ...found.filter(entry => !isCalled(entry))];
}
