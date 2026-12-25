import type { IPoint } from "@satd/viewport";

import { expect, test } from "@playwright/test";

import { addTextDraw, canvasToWindow, layer, readSelection, readSteps, readTextDraws } from "./helpers/document.helper.ts";
import { readStage } from "./helpers/stores.helper.ts";



// What the rulers cover of the stage, in CSS pixels: RULER_SIZE.
const RULER = 20;

test.describe("creating TextDraws", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("status")).toBeVisible();
  });

  test("adds text from the New menu, with a word to show and the game's own values", async ({ page }) => {
    await addTextDraw(page, "Text");

    const [text] = await readTextDraws(page);

    expect(text).toMatchObject({ name: "TextDraw1", text: "TextDraw", font: 1, useBox: false, letterSize: { x: Math.fround(0.48), y: Math.fround(1.12) }, textSize: { x: 1280, y: 1280 } });
    await expect(layer(page, "TextDraw1").locator("[data-kind]")).toHaveAttribute("data-kind", "text");
  });

  test("adds a box: text of one underscore with its box on, 120 units wide", async ({ page }) => {
    await addTextDraw(page, "Box");

    const [box] = await readTextDraws(page);

    expect(box).toMatchObject({ text: "_", useBox: true, font: 1 });
    expect(box!.textSize.x - box!.position.x).toBe(120);
    await expect(layer(page, "TextDraw1").locator("[data-kind]")).toHaveAttribute("data-kind", "box");
  });

  test("adds a sprite, whose text names a texture as library:texture", async ({ page }) => {
    await addTextDraw(page, "Sprite");

    const [sprite] = await readTextDraws(page);

    expect(sprite).toMatchObject({ font: 4, textSize: { x: 64, y: 64 }, color: 0xFFFFFFFF });
    expect(sprite!.text).toMatch(/^\w+:\w+$/);
    await expect(layer(page, "TextDraw1").locator("[data-kind]")).toHaveAttribute("data-kind", "sprite");
  });

  test("adds a model preview, in font 5 with a size", async ({ page }) => {
    await addTextDraw(page, "Model preview");

    const [preview] = await readTextDraws(page);

    expect(preview).toMatchObject({ font: 5, textSize: { x: 64, y: 64 } });
    await expect(layer(page, "TextDraw1").locator("[data-kind]")).toHaveAttribute("data-kind", "preview");
  });

  test("selects what it adds, and says no issue of any of the four", async ({ page }) => {
    for (const kind of ["Text", "Box", "Sprite", "Model preview"] as const) {
      await addTextDraw(page, kind);
    }

    expect(await readSelection(page)).toEqual(["TextDraw4"]);
    await expect(page.getByRole("status")).toHaveText("4 TextDraws, 1 selected");
    await expect(page.getByRole("contentinfo").getByRole("button", { name: "No issues" })).toBeVisible();
  });

  test("puts what it adds in the middle of what the camera shows, wherever that is", async ({ page }) => {
    const stage = await readStage(page);
    const middle: IPoint = { x: stage.x + (stage.width + RULER) / 2, y: stage.y + (stage.height + RULER) / 2 };

    await page.mouse.move(middle.x, middle.y);
    await page.mouse.wheel(300, 200);
    await page.keyboard.down("Control");
    await page.mouse.wheel(0, -300);
    await page.keyboard.up("Control");
    await addTextDraw(page, "Sprite");

    const [sprite] = await readTextDraws(page);
    const center = await canvasToWindow(page, { x: sprite!.position.x + 32, y: sprite!.position.y + 32 });

    // The position is in whole units, and a unit is a few pixels at this zoom.
    expect(Math.abs(center.x - middle.x)).toBeLessThan(8);
    expect(Math.abs(center.y - middle.y)).toBeLessThan(8);
  });

  test("is one step for each TextDraw, which undo takes back and says the kind of", async ({ page }) => {
    await addTextDraw(page, "Box");
    await addTextDraw(page, "Model preview");

    expect(await readSteps(page)).toBe(2);

    await page.getByRole("button", { name: "Undo" }).hover();
    await expect(page.getByText(/^Undo Add model preview/)).toBeVisible();

    await page.keyboard.press("ControlOrMeta+z");

    await expect(page.getByRole("status")).toHaveText("1 TextDraw, 1 selected");

    await page.keyboard.press("ControlOrMeta+z");

    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
  });

  test("adds each kind with one key", async ({ page }) => {
    await page.keyboard.press("t");
    await page.keyboard.press("b");
    await page.keyboard.press("s");
    await page.keyboard.press("m");

    expect((await readTextDraws(page)).map(textdraw => textdraw.font)).toEqual([1, 1, 4, 5]);
    expect((await readTextDraws(page))[1]?.useBox).toBe(true);
  });

  test("duplicates and deletes the selection from the buttons of the properties panel", async ({ page }) => {
    const panel = page.getByRole("complementary", { name: "Properties" });

    await addTextDraw(page, "Box");
    await panel.getByRole("button", { name: "Duplicate" }).click();

    const [box, copy] = await readTextDraws(page);

    expect(copy!.name).toBe("TextDraw2");
    expect(copy!.textSize.x - copy!.position.x).toBe(box!.textSize.x - box!.position.x);
    expect(await readSelection(page)).toEqual(["TextDraw2"]);

    await panel.getByRole("button", { name: "Delete" }).click();

    await expect(page.getByRole("status")).toHaveText("1 TextDraw");
  });
});
