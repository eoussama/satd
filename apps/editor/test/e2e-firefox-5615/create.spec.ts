import type { IPoint } from "@satd/viewport";

import { expect, test } from "@playwright/test";

import { addTextDraw, canvasToWindow, layer, property, readSelection, readSteps, readTextDraws, setTextDraws, takeTool } from "./helpers/document.helper.ts";
import { command } from "./helpers/menu.helper.ts";
import { readStage, readStageCursor } from "./helpers/stores.helper.ts";
import { clickCanvas, dragCanvas } from "./helpers/tool.helper.ts";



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

  test("adds each kind in the middle with its key and Enter, which go on to what it shows as they do for one that is there", async ({ page }) => {
    const opened = {
      t: property(page, "Text"),
      b: page.getByRole("dialog", { name: "Box color" }),
      // Without game files there is no texture to pick from, and the field that names one has the caret.
      s: property(page, "Picture, texture"),
      m: page.getByRole("dialog", { name: "Pick a model" }),
    };

    for (const [key, target] of Object.entries(opened)) {
      await page.keyboard.press(key);
      await page.keyboard.press("Enter");
      await expect(target.and(page.locator(":focus")).or(target.locator(":focus"))).toHaveCount(1);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
    }

    expect((await readTextDraws(page)).map(textdraw => textdraw.font)).toEqual([1, 1, 4, 5]);
    expect((await readTextDraws(page))[1]?.useBox).toBe(true);
  });

  test.describe("by dragging", () => {
    // The game's screen is 640 by 448 pixels, so that a canvas unit is as wide as it is tall, and nothing is near anything else.
    // It shows at 100%, where a unit is a pixel of the window: a mouse stands on whole pixels, and Firefox tells of no others.
    test.beforeEach(async ({ page }) => {
      await setTextDraws(page, []);
      await page.keyboard.press("ControlOrMeta+0");
    });

    test("draws a box, a sprite and a model preview where the drag goes and as large, each as one step that is selected", async ({ page }) => {
      const before = await readSteps(page);

      for (const [key, from, to] of [["b", { x: 30, y: 40 }, { x: 190, y: 120 }], ["s", { x: 300, y: 110 }, { x: 240, y: 40 }], ["m", { x: 30, y: 300 }, { x: 110, y: 220 }]] as const) {
        await page.keyboard.press(key);
        await expect.poll(() => readStageCursor(page)).toBe("crosshair");
        await dragCanvas(page, from, to, { keys: ["ControlOrMeta"] });
      }

      const [box, sprite, preview] = await readTextDraws(page);

      expect(box).toMatchObject({ text: "_", useBox: true, position: { x: 34, y: 44 }, textSize: { x: 186 } });
      expect(box!.letterSize.y).toBeCloseTo(8, 1);
      expect(sprite).toMatchObject({ font: 4, position: { x: 240, y: 40 }, textSize: { x: 60, y: 70 } });
      expect(preview).toMatchObject({ font: 5, position: { x: 30, y: 220 }, textSize: { x: 80, y: 80 } });
      expect(await readSelection(page)).toEqual(["TextDraw3"]);
      expect(await readSteps(page)).toBe(before + 3);
      expect(await readStageCursor(page)).not.toBe("crosshair");
      await expect(page.getByRole("contentinfo").getByRole("button", { name: "No issues" })).toBeVisible();
    });

    test("draws a text that wraps where the drag ends, and takes what is typed next", async ({ page }) => {
      await page.keyboard.press("t");
      await dragCanvas(page, { x: 30, y: 40 }, { x: 132, y: 90 }, { keys: ["ControlOrMeta"] });
      await expect(property(page, "Text")).toBeFocused();
      await page.keyboard.type("Best speed on the board");

      const [text] = await readTextDraws(page);

      expect(text).toMatchObject({ text: "Best speed on the board", position: { x: 30 }, letterSize: { x: Math.fround(0.48), y: Math.fround(1.12) } });
      // The shadow of the letters reaches two units past where they wrap, and what is seen ends where the drag did.
      expect(text!.textSize.x).toBe(130);

      await page.keyboard.press("Escape");
      await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    });

    test("puts one of the usual size where it is clicked", async ({ page }) => {
      await page.keyboard.press("s");
      await clickCanvas(page, { x: 100, y: 300 }, { keys: ["ControlOrMeta"] });

      expect((await readTextDraws(page))[0]).toMatchObject({ position: { x: 100, y: 300 }, textSize: { x: 64, y: 64 } });
      expect(await readSelection(page)).toEqual(["TextDraw1"]);
    });

    test("begins from the New menu and from the command menu too, which leave the keys with the canvas", async ({ page }) => {
      await takeTool(page, "Sprite");
      await dragCanvas(page, { x: 30, y: 40 }, { x: 70, y: 80 }, { keys: ["ControlOrMeta"] });
      await command(page, "new box", /^New box/);
      await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
      await dragCanvas(page, { x: 230, y: 240 }, { x: 330, y: 300 }, { keys: ["ControlOrMeta"] });

      expect((await readTextDraws(page)).map(({ font, useBox }) => [font, useBox])).toEqual([[4, false], [1, true]]);
    });

    test("says in the status bar what is drawn, and shows the tool on the New button until it is put down", async ({ page }) => {
      const status = page.locator("[data-slot=tool-status]");
      const button = page.getByRole("button", { name: "New", exact: true });

      await page.keyboard.press("m");
      await expect(status).toHaveText(/^Drag to draw a model preview\./);
      await expect(button.locator("[data-kind=preview]")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(status).toHaveCount(0);
      await expect(button.locator("[data-kind]")).toHaveCount(0);
      expect(await readTextDraws(page)).toEqual([]);
    });

    test("puts the tool down with V, so that the next click selects", async ({ page }) => {
      await setTextDraws(page, [{ name: "Icon", font: 4, text: "hud:radardisc", position: { x: 100, y: 100 }, textSize: { x: 80, y: 60 } }]);
      await page.keyboard.press("b");
      await expect.poll(() => readStageCursor(page)).toBe("crosshair");
      await page.keyboard.press("v");
      await clickCanvas(page, { x: 140, y: 130 });

      expect(await readSelection(page)).toEqual(["Icon"]);
      expect(await readTextDraws(page)).toHaveLength(1);
    });

    test("keeps to a square with Shift, grows from the middle with Alt, and is given up with Escape", async ({ page }) => {
      await page.keyboard.press("s");
      await dragCanvas(page, { x: 30, y: 40 }, { x: 70, y: 120 }, { keys: ["Shift"], holds: true });
      expect((await readTextDraws(page))[0]?.textSize).toEqual({ x: 80, y: 80 });

      await page.keyboard.press("Escape");
      expect(await readTextDraws(page)).toEqual([]);
      await page.mouse.up();
      await page.keyboard.up("Shift");
      expect(await readTextDraws(page)).toEqual([]);

      // The tool is as it was before the drag that was given up.
      await dragCanvas(page, { x: 100, y: 100 }, { x: 130, y: 110 }, { keys: ["Alt"] });
      expect((await readTextDraws(page))[0]).toMatchObject({ position: { x: 70, y: 90 }, textSize: { x: 60, y: 20 } });
    });

    test("catches on what is there, where it begins and where it ends", async ({ page }) => {
      await setTextDraws(page, [{ name: "Panel", font: 4, text: "hud:radardisc", position: { x: 100, y: 100 }, textSize: { x: 80, y: 60 } }]);
      await page.keyboard.press("s");
      await dragCanvas(page, { x: 182, y: 98 }, { x: 250, y: 158 });

      const drawn = (await readTextDraws(page))[1]!;

      expect(drawn.position).toEqual({ x: 180, y: 100 });
      expect(drawn.position.y + drawn.textSize.y).toBe(160);
    });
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
