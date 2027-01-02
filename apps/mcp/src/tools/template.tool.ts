import { parseSheetColor } from "@satd/dsl";
import { foldSheet } from "@satd/link";
import { colorSheet, TEMPLATES } from "@satd/template";
import * as z from "zod/v4";
import { SCREEN_HEIGHT, SCREEN_WIDTH } from "../consts/index.ts";
import { writeNewFile } from "../core/file.helper.ts";
import { showScreen } from "../core/look.helper.ts";
import { parseScreen } from "../core/screen.helper.ts";
import { createTool } from "./create.helper.ts";



/**
 * @description
 * Gives a whole screen to begin with
 */
export const templateTool = createTool({
  name: "start_from_template",
  title: "Start from a template",
  description: "A whole, well made screen to begin with: a login, a shop, an inventory, a speedometer, the stats of a player, a scoreboard, a dialog with someone, or a phone with its apps. You get its text and a picture of it. Change the texts, the rows and the colors to what the person wants.",
  input: z.object({
    template: z.enum(TEMPLATES.map(({ id }) => id) as [string, ...Array<string>]).describe("Which one."),
    color: z.string().optional().describe("The color that stands out in it, such as #3D8BFF, in place of its own."),
    file: z.string().optional().describe("The path of the .tds file it is written into, which must not be there yet."),
  }),
  isReading: false,
  run: async ({ color, file, template: id }, game) => {
    const template = TEMPLATES.find(one => one.id === id);

    if (template === undefined) {
      throw new Error(`There is no template ${id}.`);
    }

    const accent = color === undefined ? template.colors[0] : parseSheetColor(color);

    if (accent === null) {
      throw new Error(`${color} is no color. Write it as #RRGGBB.`);
    }

    const text = foldSheet(colorSheet(template, accent));
    const path = file === undefined ? null : await writeNewFile(file, text, [".tds"]);
    const { picture, text: said } = await showScreen(parseScreen(text), game, { width: SCREEN_WIDTH, height: SCREEN_HEIGHT });

    return { text: `${path === null ? "" : `Written to ${path}.\n\n`}\`\`\`text\n${text.trimEnd()}\n\`\`\`\n\n${said}`, picture };
  },
});
