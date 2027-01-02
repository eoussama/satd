import type { ITextDraw } from "@satd/model";

import { printSheet } from "@satd/dsl";
import { createDocument } from "@satd/model";
import { importPawn } from "@satd/pawn";
import { toMeantScript } from "@satd/plain";
import * as z from "zod/v4";
import { readTextFile, writeTextFile } from "../core/file.helper.ts";
import { showScreen } from "../core/look.helper.ts";
import { parseScreen } from "../core/screen.helper.ts";
import { createTool } from "./create.helper.ts";



/**
 * @description
 * Give each TextDraw the id its name gives it, which a text does not have to say
 *
 * @param textdraws - The TextDraws
 * @returns The same with those ids, or as they are where two have one name
 */
function withPlainIds(textdraws: ReadonlyArray<ITextDraw>): ReadonlyArray<ITextDraw> {
  return new Set(textdraws.map(({ name }) => name)).size === textdraws.length ? textdraws.map(textdraw => ({ ...textdraw, id: textdraw.name })) : textdraws;
}

/**
 * @description
 * Makes a screen of Pawn code
 */
export const importTool = createTool({
  name: "import_pawn",
  title: "Import Pawn code",
  description: "Make a screen of the TextDraws some Pawn code creates, to look at it, change it and export it again. Everything else of the script is left aside.",
  input: z.object({
    code: z.string().optional().describe("The code. Give this or `script`."),
    script: z.string().optional().describe("The path of the .pwn or .inc file."),
    name: z.string().default("Imported").describe("What the screen is called."),
    into: z.string().optional().describe("The path of the .tds file the screen is written into, which must not be there yet. Without it you get its text."),
  }),
  isReading: false,
  run: async ({ code, into, name, script }, game) => {
    if (code === undefined && script === undefined) {
      throw new Error("Give the code as `code`, or as `script`, the path of a .pwn or .inc file.");
    }

    const source = toMeantScript(code ?? await readTextFile(script ?? "", [".pwn", ".inc", ".p", ".txt"]));
    const { issues, textdraws, unattributed } = importPawn(source);

    if (textdraws.length === 0) {
      throw new Error("No TextDraw is created in that code.");
    }

    const text = printSheet(createDocument({ name, textdraws: withPlainIds(textdraws.map(({ textdraw }) => textdraw)) }));
    const path = into === undefined ? null : await writeTextFile(into, text, [".tds"]);
    const { picture, text: said } = await showScreen(parseScreen(text), game);
    const lost = [...issues.map(({ message, range }) => `- line ${source.slice(0, range.start).split("\n").length}: ${message}`), ...unattributed.length === 0 ? [] : [`- ${unattributed.length} calls are for TextDraws the code does not create.`]];

    return { text: [path === null ? `\`\`\`text\n${text.trimEnd()}\n\`\`\`` : `Written to ${path}.`, said, ...lost.length === 0 ? [] : [`Of the code:\n${lost.slice(0, 20).join("\n")}`]].join("\n\n"), picture };
  },
});
