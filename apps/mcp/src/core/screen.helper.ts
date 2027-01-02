import type { IReadScreen, IScreenSource } from "../types/index.ts";

import { ESheetProperty, parseSheet } from "@satd/dsl";
import { unfoldSheet } from "@satd/link";
import { ESeverity } from "@satd/model";
import { readTextFile } from "./file.helper.ts";



/**
 * @description
 * What an AI may put around a text though it was asked for the text alone
 */
const FENCE = /^\s*```[\w-]*\n([\s\S]*?)\n```\s*$/;

/**
 * @description
 * Read a text as a screen. It never throws: what is wrong with it is listed, and everything else of it is read.
 *
 * @param text - The text
 * @returns The screen
 */
export function parseScreen(text: string): IReadScreen {
  const own = (FENCE.exec(text)?.[1] ?? text).replaceAll(/\r\n?/g, "\n");
  // What is wrong is told by where it stands in the text that was written, and not in the longer one.
  const { outline, problems } = parseSheet(own.replaceAll(/^([ \t]*)piece-names\s*:[^\n]*$/gm, "$1"));
  const whole = unfoldSheet(own);
  const lost = outline.groups
    .filter(({ declarations, piece, rules }) => piece === undefined && rules.length === 0 && declarations.some(({ property }) => property === ESheetProperty.PIECE))
    .map(({ start }) => {
      const before = own.slice(0, start).split("\n");

      return { line: before.length, column: (before.at(-1) ?? "").length + 1, severity: ESeverity.ERROR, message: "Nothing of this group is drawn. It has to say `piece`, such as \"panel 1\", `piece-place` and `piece-screen`." };
    });

  return { text: whole, document: parseSheet(whole).document, problems: [...problems, ...lost] };
}

/**
 * @description
 * Read the screen a tool is handed
 *
 * @param source - The file it is in, or its text
 * @returns A promise that settles with the screen, or rejects with what to do about it where there is none
 */
export async function readScreen(source: IScreenSource): Promise<IReadScreen> {
  const { file, text } = source;

  if (text !== undefined && text.trim() !== "") {
    return parseScreen(text);
  }

  if (file === undefined || file.trim() === "") {
    throw new Error("Give the screen as `file`, the path of a .tds file, or as `text`.");
  }

  return parseScreen(await readTextFile(file, [".tds", ".txt"]));
}
