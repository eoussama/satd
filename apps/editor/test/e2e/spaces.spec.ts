import type { Page } from "@playwright/test";
import type { ITextDraw } from "@satd/model";
import type { IRect } from "@satd/viewport";

import { expect, test } from "@playwright/test";
import { createTextDraw, EAlignment, EFont } from "@satd/model";

import { codeField } from "./helpers/code.helper.ts";
import { addTextDraw, property, readTextDraws, setTextDraws } from "./helpers/document.helper.ts";
import { playGame, removeFolder, writeGameFolder } from "./helpers/game.helper.ts";
import { paste } from "./helpers/keyboard.helper.ts";
import { expectPainted, SCREEN, show } from "./helpers/paint.helper.ts";
import { waitForDrawing } from "./helpers/pixels.helper.ts";
import { openEditor, pickFromDocumentMenu } from "./helpers/project.helper.ts";
import { paintReference } from "./helpers/reference.helper.ts";
import { readStage } from "./helpers/stores.helper.ts";



/**
 * @description
 * Texts that end in spaces, or have nothing else, each with the text a player is to see for it
 */
const TEXTS = [["Hello ", "Hello"], ["Hello   ", "Hello"], ["Hello ~n~World ", "Hello ~n~World"], ["~r~Red~w~ ", "~r~Red~w~"], [" ", "_"], ["", "_"]] as const;

/**
 * @description
 * Those texts with a box behind them, in every alignment, one under the other
 *
 * @param which - Which of the two texts of each pair
 * @returns The TextDraws
 */
function makeTexts(which: 0 | 1): Array<ITextDraw> {
  return TEXTS.flatMap((pair, row) => [EAlignment.LEFT, EAlignment.CENTER, EAlignment.RIGHT].map(alignment => createTextDraw({
    id: `t${row}${alignment}`,
    name: `t${row}${alignment}`,
    text: pair[which],
    font: EFont.SUBTITLES,
    alignment,
    position: { x: alignment === EAlignment.LEFT ? 20 : alignment === EAlignment.CENTER ? 320 : 620, y: 16 + row * 70 },
    letterSize: { x: 0.4, y: 1.6 },
    textSize: alignment === EAlignment.LEFT ? { x: 180, y: 12 } : { x: 12, y: 160 },
    useBox: true,
    boxColor: 0x803030FF,
    shadow: 0,
  })));
}

/**
 * @description
 * Take a picture of the stage, once it has drawn what the document is now: the canvas, with the frame and the handles of what is selected
 *
 * @param page - The page the editor is on
 * @returns A promise that settles with the picture
 */
async function takeStage(page: Page): Promise<string> {
  const { x, y, width, height }: IRect = await readStage(page);

  await waitForDrawing(page);

  return (await page.screenshot({ clip: { x, y, width, height } })).toString("base64");
}

test.describe("a text that ends in a space", () => {
  let game = "";

  test.beforeAll(async () => {
    game = await writeGameFolder();
  });

  test.afterAll(async () => {
    await removeFolder(game);
  });

  test.beforeEach(async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openEditor(page);
  });

  test("is drawn in the game view as a player sees it, pixel for pixel, with its last line and the whole of its box", async ({ page }) => {
    await playGame(page, game);

    const clip = await show(page, makeTexts(0));

    await expectPainted(page, clip, await paintReference(makeTexts(1), SCREEN));
  });

  test("is drawn, framed and given its handles in the outline as it is without the space", async ({ page }) => {
    const pictures: Array<string> = [];

    for (const which of [0, 1] as const) {
      await setTextDraws(page, makeTexts(which));
      await page.keyboard.press("ControlOrMeta+a");
      pictures.push(await takeStage(page));
    }

    expect(pictures[0]).toBe(pictures[1]);
  });

  test("stays where it is while it is typed, and never loses its letters or its box between two words", async ({ page }) => {
    await addTextDraw(page, "Text");
    await page.getByRole("switch", { name: "Use box", exact: true }).click();
    await property(page, "Text").focus();
    await property(page, "Text").selectText();
    await page.keyboard.type("Hello");

    const word = await takeStage(page);

    for (const _ of [1, 2, 3]) {
      await page.keyboard.type(" ");

      expect(await takeStage(page)).toBe(word);
    }

    await page.keyboard.type("you");

    expect(await takeStage(page)).not.toBe(word);

    // The document has every space that was typed, and the field the caret after them.
    await expect(property(page, "Text")).toHaveValue("Hello   you");
    expect((await readTextDraws(page))[0]?.text).toBe("Hello   you");
  });

  test("is exported without the space for either server, and one with nothing in it as an underscore", async ({ page }) => {
    await setTextDraws(page, [{ name: "A", text: "Hello " }, { name: "B", text: "" }, { name: "C", text: "   " }]);
    await pickFromDocumentMenu(page, /^Export to Pawn/);

    const dialog = page.getByRole("dialog", { name: "Export to Pawn" });

    for (const server of ["SA-MP", "open.mp"]) {
      await dialog.getByRole("button", { name: server, exact: true }).click();

      await expect(dialog).toContainText("A = TextDrawCreate(0.0, 0.0, \"Hello\");");
      await expect(dialog).toContainText("B = TextDrawCreate(0.0, 0.0, \"_\");");
      await expect(dialog).toContainText("C = TextDrawCreate(0.0, 0.0, \"_\");");
    }

    expect((await readTextDraws(page)).map(textdraw => textdraw.text)).toEqual(["Hello ", "", "   "]);
  });

  test("is told of when it is imported, and keeps the space it has in the code", async ({ page }) => {
    await pickFromDocumentMenu(page, /^Import from Pawn/);
    await expect(codeField(page)).toBeFocused();
    await paste(page, "a = TextDrawCreate(1.0, 2.0, \"Hello \");");

    await expect(page.getByRole("list", { name: "Guessed" }).getByRole("button")).toHaveText([/^Warning: aLine 1A SA-MP server sends the space at its end.*shown and exported without the space\.$/]);

    await page.getByRole("button", { name: "Add to the document" }).click();

    await expect.poll(async () => (await readTextDraws(page)).map(textdraw => textdraw.text)).toEqual(["Hello "]);
  });
});
