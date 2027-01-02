import { EPawnTarget } from "@satd/pawn";
import * as z from "zod/v4";
import { writeTextFile } from "../core/file.helper.ts";
import { SOURCE } from "../core/schema.helper.ts";
import { readScreen } from "../core/screen.helper.ts";
import { writeScript } from "../core/script.helper.ts";
import { createTool } from "./create.helper.ts";



/**
 * @description
 * Makes the Pawn code of a screen
 */
export const exportTool = createTool({
  name: "export_pawn",
  title: "Export Pawn code",
  description: "The Pawn code that makes a screen, for open.mp or SA-MP: every TextDraw with its settings, and functions that create it, show it to a player, hide it, and get called when a player clicks something of it. Write it into an include of its own with `into`, so that it can be exported again after the screen was changed. What a click does is the person's: have those functions call theirs, in another file, for what is written in this one is lost when it is exported again.",
  input: z.object({
    ...SOURCE,
    target: z.enum(Object.values(EPawnTarget)).default(EPawnTarget.OPEN_MP).describe("The server."),
    name: z.string().regex(/^(?:[A-Z]\w{0,19})?$/i).default("Screen").describe("What the functions are named after: with \"Shop\" a script calls ShowShop and HideShop, which call the others."),
    functions: z.boolean().default(true).describe("Whether the code has the functions that show and hide the screen and tell of clicks, beside the ones that create it."),
    colors: z.enum(["values", "names"]).default("values").describe("Whether the colors of a @palette are written as their values, or as #define lines by their names."),
    into: z.string().optional().describe("The path of the .inc or .pwn file the code is written into. Without it you get the code itself."),
    over: z.boolean().default(false).describe("Whether the file may be written over. Say true only for one that holds nothing but code this tool made."),
  }),
  isReading: false,
  isReplacing: true,
  run: async (given) => {
    const { document } = await readScreen(given);

    if (document.textdraws.length === 0) {
      throw new Error("There is no TextDraw in it, so there is no code to make.");
    }

    const { code, issues } = writeScript(document, { target: given.target, name: given.name, hasFunctions: given.functions, hasNames: given.colors === "names" });
    const said = issues.map(({ message }) => `- ${message}`).join("\n");
    const path = given.into === undefined ? null : await writeTextFile(given.into, code, [".inc", ".pwn"], given.over);

    return { text: [path === null ? `\`\`\`pawn\n${code.trimEnd()}\n\`\`\`` : `Written to ${path}, ${code.trimEnd().split("\n").length} lines.`, ...said === "" ? [] : [said]].join("\n\n"), picture: null };
  },
});
