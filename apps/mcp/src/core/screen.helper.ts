import type { ISheet } from "@satd/dsl";

import type { IReadScreen, IScreenSource } from "../types/index.ts";

import { ESheetProperty, parseSheet } from "@satd/dsl";
import { blankPartNames, unfoldSheet } from "@satd/link";
import { ESeverity } from "@satd/model";
import { toMeantSheet } from "@satd/plain";
import { findTextFile, readTextFile, toFullPath, writeTextFile } from "./file.helper.ts";



/**
 * @description
 * What the name of a file ends with that a screen is written into
 */
const KINDS: ReadonlyArray<string> = [".tds"];

/**
 * @description
 * Check if a text says anything of a screen that the language knows, be the rest of it wrong, and is no other text
 *
 * @param outline - Where everything in the text stands
 * @returns True if it does, false otherwise
 */
function saysScreen(outline: ISheet["outline"]): boolean {
  return outline.palettes.length > 0 || [...outline.rules, ...outline.groups].some(({ declarations }) => declarations.some(({ property }) => property !== null));
}

/**
 * @description
 * Read a text as a screen. It never throws: what is wrong with it is listed, and everything else of it is read.
 *
 * @param given - The text, as a file has it or an AI wrote it
 * @returns The screen
 */
export function parseScreen(given: string): IReadScreen {
  const source = toMeantSheet(given);
  // What is wrong is told by where it stands in the text that was written, and not in the longer one.
  const plain = blankPartNames(source);
  const { document, outline, problems } = parseSheet(plain);
  const text = unfoldSheet(source);
  const lost = outline.groups
    .filter(({ declarations, piece, rules }) => piece === undefined && rules.length === 0 && declarations.some(({ property }) => property === ESheetProperty.PIECE))
    .map(({ start }) => {
      const before = source.slice(0, start).split("\n");

      return { line: before.length, column: (before.at(-1) ?? "").length + 1, severity: ESeverity.ERROR, message: "Nothing of this group is drawn. It has to say `piece`, such as \"panel 1\", `piece-place` and `piece-screen`." };
    });

  return {
    source,
    text,
    isScreen: saysScreen(outline),
    document: text === plain ? document : parseSheet(text).document,
    problems: [...problems, ...lost],
  };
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

/**
 * @description
 * Write a screen to a .tds file, with its folder where there is none. A file that holds something else is not written over, whatever it is called.
 *
 * @param path - The path
 * @param screen - The screen
 * @returns A promise that settles with the whole path, or rejects where the file stays as it is
 */
export async function writeScreen(path: string, screen: IReadScreen): Promise<string> {
  const old = await findTextFile(path, KINDS);

  if (old !== null && old.trim() !== "" && !saysScreen(parseSheet(blankPartNames(toMeantSheet(old))).outline)) {
    throw new Error(`${toFullPath(path)} is there already and holds no screen, so it stays as it is. Write to another file.`);
  }

  return writeTextFile(path, screen.source, KINDS, true);
}
