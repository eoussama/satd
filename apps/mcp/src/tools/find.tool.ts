import type { IGameThing } from "../core/find.helper.ts";
import type { IGameSource } from "../types/index.ts";

import { CANVAS_HEIGHT, CANVAS_WIDTH, createDocument, createTextDraw, EAlignment } from "@satd/model";
import * as z from "zod/v4";
import { findColors, findModels, findPictures } from "../core/find.helper.ts";
import { paintScreen, toPart } from "../core/paint.helper.ts";
import { createTool } from "./create.helper.ts";



/**
 * @description
 * How many are told of, and how many of those are shown beside one another
 */
const MOST = 80;
const SHOWN = 32;

/**
 * @description
 * How the pictures of what was found are laid out: so many in a row, each as wide and as high as this
 */
const COLUMNS = 8;
const CELL = { width: CANVAS_WIDTH / COLUMNS, height: 64 };

/**
 * @description
 * Show what was found, each over its name, as the game draws it
 *
 * @param found - What was found
 * @param isModel - Whether it is models, and not pictures
 * @param game - What the server draws with
 * @returns A promise that settles with the picture
 */
async function showFound(found: ReadonlyArray<IGameThing>, isModel: boolean, game: IGameSource): ReturnType<typeof paintScreen> {
  const textdraws = found.slice(0, SHOWN).flatMap(({ value }, index) => {
    const [x, y] = [(index % COLUMNS) * CELL.width, Math.floor(index / COLUMNS) * CELL.height];
    const look = { position: { x: x + 20, y: y + 2 }, textSize: { x: 40, y: 50 }, color: 0xFFFFFFFF };

    return [
      createTextDraw({ id: `${index}`, name: `picture_${index}`, ...look, ...isModel ? { font: 5, text: "_", previewModel: Number(value), backgroundColor: 0 } : { font: 4, text: value } }),
      createTextDraw({ id: `${index}-name`, name: `name_${index}`, text: value.split(":").at(-1) ?? "", position: { x: x + CELL.width / 2, y: y + 53 }, alignment: EAlignment.CENTER, letterSize: { x: 0.16, y: 0.75 }, shadow: 0, outline: 1 }),
    ];
  });
  const rows = Math.ceil(Math.min(found.length, SHOWN) / COLUMNS);

  const size = { width: CANVAS_WIDTH * 2, height: CANVAS_HEIGHT * 2 };

  return paintScreen(createDocument({ name: "found", textdraws }), game, {
    ...size,
    behind: { width: 1, height: 1, pixels: Uint8Array.of(70, 78, 92, 255) },
    part: toPart({ x: 0, y: 0, width: CANVAS_WIDTH, height: Math.min(CANVAS_HEIGHT, rows * CELL.height) }, size),
  });
}

/**
 * @description
 * Finds what the game has
 */
export const findTool = createTool({
  name: "find",
  title: "Find pictures, models and colors",
  description: "Find what a screen can show of the game: its pictures (icons, arrows, cards) for `font: 4`, its models (people, vehicles, weapons, objects) for `font: 5`, and the colors with a name and the paint numbers of vehicles. Say what you look for in English, such as \"heart\", \"arrow\", \"weapon\" or \"infernus\". Where this server knows the folder of the game you see them too.",
  input: z.object({
    what: z.enum(["picture", "model", "color"]).describe("What to look for."),
    words: z.string().default("").describe("What it shows or is called. Leave it out for all there are."),
  }),
  isReading: true,
  run: async ({ what, words }, game) => {
    const found = { picture: findPictures, model: findModels, color: findColors }[what](words);

    if (found.length === 0) {
      return { text: `Nothing was found for ${JSON.stringify(words)}. Try another word, or leave it out for the whole list.`, picture: null };
    }

    // The paints are no more than a number each, and nothing tells which of them somebody is after.
    const most = what === "color" ? found.length : MOST;
    const lines = found.slice(0, most).map(({ about, value }) => about === "" ? value : `${value} (${about})`);
    const picture = what === "color" || game.folder === null ? null : await showFound(found, what === "model", game);

    return {
      text: [
        `${lines.join("\n")}${found.length > most ? `\nand ${found.length - most} more: say more of what you look for.` : ""}`,
        ...picture !== null && found.length > SHOWN ? [`The first ${SHOWN} are shown.`] : [],
        ...picture?.notes ?? [],
      ].join("\n\n"),
      picture,
    };
  },
});
