import type { Page } from "@playwright/test";

import { Buffer } from "node:buffer";
import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";
import { createDocument, createTextDraw, EFont } from "@satd/model";

import { openPawn, openText, readPawn, readText } from "./helpers/code.helper.ts";
import { canvasToWindow, property, readSelection, readSteps, setTextDraws } from "./helpers/document.helper.ts";
import { pullGuide, readGuides, rulerToWindow } from "./helpers/guide.helper.ts";
import { activeRow, menuField, menuRow, openMenu } from "./helpers/menu.helper.ts";
import { readPixels } from "./helpers/pixels.helper.ts";
import { openEditor, pickFromDocumentMenu, saveStatus, toast, waitUntilSaved, withoutFilePickers } from "./helpers/project.helper.ts";
import { readStage, readStageCursor } from "./helpers/stores.helper.ts";
import { clickCanvas, dragCanvas, readTextDraw } from "./helpers/tool.helper.ts";



/**
 * @description
 * A panel that is large, and an icon beside it that is not
 */
const HUD = [
  { name: "Panel", font: EFont.SPRITE, text: "LD_SPAC:white", position: { x: 100, y: 100 }, textSize: { x: 200, y: 200 } },
  { name: "Icon", font: EFont.SPRITE, text: "hud:radardisc", position: { x: 400, y: 200 }, textSize: { x: 40, y: 40 } },
];

/**
 * @description
 * The color of a guide, as the canvas holds it: the token --guideline of the style sheet
 */
const GUIDELINE = [10, 138, 160, 255];

/**
 * @description
 * Count the pixels across the stage that have the color of a guide, along the row a little over its bottom
 *
 * @param page - The page the editor is on
 * @returns How many there are
 */
async function countAcross(page: Page): Promise<number> {
  const { width, height } = await readStage(page);
  const row = await readPixels(page, "overlay", { x: 0, y: Math.round(height) - 5, width: Math.round(width), height: 1 });

  return Array.from({ length: row.length / 4 }, (_, index) => row.slice(index * 4, index * 4 + 4)).filter(pixel => pixel.join() === GUIDELINE.join()).length;
}

/**
 * @description
 * Show the game's screen at 100%, where a canvas unit is a pixel of the window, for a drag that is to end at one unit and no other:
 * a mouse stands on whole pixels, and Firefox tells of no others
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once it shows so
 */
async function showUnits(page: Page): Promise<void> {
  await page.keyboard.press("ControlOrMeta+0");
  await expect(page.getByRole("textbox", { name: "Zoom" })).toHaveValue("100%");
}

test.describe("the guides", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
    await setTextDraws(page, HUD);
  });

  test("come out of the rulers: a horizontal one out of the top, a vertical one out of the left, with an undo for each", async ({ page }) => {
    const top = await rulerToWindow(page, "top");
    const left = await rulerToWindow(page, "left");

    await page.mouse.move(top.x, top.y);
    expect(await readStageCursor(page)).toBe("ns-resize");
    await page.mouse.move(left.x, left.y);
    expect(await readStageCursor(page)).toBe("ew-resize");

    await pullGuide(page, "top", { x: 350, y: 60 });
    await pullGuide(page, "left", { x: 360, y: 60 });

    expect(await readGuides(page)).toEqual(["y 60", "x 360"]);
    await expect(page.locator("[data-slot=guide-head]").getByText("Vertical guide")).toBeVisible();
    await expect(property(page, "Position X")).toHaveValue("360");

    await page.keyboard.press("ControlOrMeta+z");
    expect(await readGuides(page)).toEqual(["y 60"]);
    await page.keyboard.press("ControlOrMeta+z");
    expect(await readGuides(page)).toEqual([]);
    await page.keyboard.press("ControlOrMeta+Shift+z");
    await page.keyboard.press("ControlOrMeta+Shift+z");
    expect(await readGuides(page)).toEqual(["y 60", "x 360"]);
  });

  test("are not made where they are let go of over the ruler again or off the canvas, nor on Escape", async ({ page }) => {
    const steps = await readSteps(page);
    const back = await rulerToWindow(page, "top");
    const stage = await readStage(page);

    for (const place of [{ x: back.x + 40, y: back.y }, { x: stage.x - 60, y: 400 }, { x: back.x, y: stage.y - 20 }]) {
      await pullGuide(page, "top", { x: 350, y: 60 }, { holds: true });
      await page.mouse.move(place.x, place.y, { steps: 4 });
      await page.mouse.up();
    }

    await pullGuide(page, "top", { x: 350, y: 60 }, { holds: true });
    await page.keyboard.press("Escape");
    await page.mouse.up();

    expect(await readGuides(page)).toEqual([]);
    expect(await readSteps(page)).toBe(steps);
  });

  test("are a line of one pixel at every zoom, and none while they are hidden", async ({ page }) => {
    await pullGuide(page, "left", { x: 360, y: 60 });
    await page.keyboard.press("Escape");

    expect(await countAcross(page)).toBe(1);

    for (const keys of ["ControlOrMeta+=", "ControlOrMeta+=", "ControlOrMeta+-", "ControlOrMeta+-", "ControlOrMeta+-", "ControlOrMeta+-"]) {
      await page.keyboard.press(keys);
      expect(await countAcross(page), keys).toBe(1);
    }

    await page.keyboard.press("Shift+g");
    expect(await countAcross(page)).toBe(0);
    await page.keyboard.press("Shift+g");
    expect(await countAcross(page)).toBe(1);
  });

  test("are moved by a drag, by the arrow keys and by typing, and deleted by Delete and by a drag onto the ruler", async ({ page }) => {
    await showUnits(page);
    await pullGuide(page, "left", { x: 360, y: 60 });
    await dragCanvas(page, { x: 360, y: 30 }, { x: 330, y: 40 });
    expect(await readGuides(page)).toEqual(["x 330"]);

    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Shift+ArrowRight");
    expect(await readGuides(page)).toEqual(["x 341"]);

    // The two keys are one step, and the drag before them another.
    await page.keyboard.press("ControlOrMeta+z");
    expect(await readGuides(page)).toEqual(["x 330"]);

    await page.keyboard.press("Enter");
    await expect(property(page, "Position X")).toBeFocused();
    await page.keyboard.type("320.5");
    await page.keyboard.press("Enter");
    expect(await readGuides(page)).toEqual(["x 320.5"]);
    await page.keyboard.press("Escape");

    await page.keyboard.press("Delete");
    expect(await readGuides(page)).toEqual([]);
    await page.keyboard.press("ControlOrMeta+z");
    expect(await readGuides(page)).toEqual(["x 320.5"]);

    const ruler = await rulerToWindow(page, "left");
    const line = await canvasToWindow(page, { x: 320.5, y: 60 });

    await page.mouse.move(line.x, line.y);
    expect(await readStageCursor(page)).toBe("ew-resize");
    await page.mouse.down();
    await page.mouse.move(ruler.x, ruler.y, { steps: 6 });
    await page.mouse.up();
    expect(await readGuides(page)).toEqual([]);
    expect(await readTextDraw(page, "Panel")).toMatchObject({ position: { x: 100, y: 100 } });
  });

  test("stay where they are as they are dragged along themselves from beside their line, which is no step", async ({ page }) => {
    await pullGuide(page, "left", { x: 360, y: 60 });

    const steps = await readSteps(page);
    const { x, y } = await canvasToWindow(page, { x: 360, y: 20 });

    await page.mouse.move(x + 3, y);
    await page.mouse.down();
    await page.mouse.move(x + 3, y + 40, { steps: 4 });
    await page.mouse.up();
    expect(await readGuides(page)).toEqual(["x 360"]);
    expect(await readSteps(page)).toBe(steps);
  });

  test("have what is dragged and resized catch on them, while they show and unless Control is held", async ({ page }) => {
    await pullGuide(page, "left", { x: 357, y: 60 });
    await clickCanvas(page, { x: 600, y: 400 });
    await dragCanvas(page, { x: 420, y: 230 }, { x: 374, y: 230 });
    expect((await readTextDraw(page, "Icon")).position.x).toBe(357);
    await page.keyboard.press("ControlOrMeta+z");

    await dragCanvas(page, { x: 420, y: 230 }, { x: 375, y: 230 }, { keys: ["Control"] });
    expect((await readTextDraw(page, "Icon")).position.x).not.toBe(357);
    await page.keyboard.press("ControlOrMeta+z");

    await clickCanvas(page, { x: 200, y: 280 });
    await dragCanvas(page, { x: 300, y: 200 }, { x: 354, y: 200 });
    expect((await readTextDraw(page, "Panel")).textSize.x).toBe(257);
    await page.keyboard.press("ControlOrMeta+z");

    await page.keyboard.press("Shift+g");
    await clickCanvas(page, { x: 600, y: 400 });
    await dragCanvas(page, { x: 420, y: 230 }, { x: 375, y: 230 });
    expect((await readTextDraw(page, "Icon")).position.x).toBe(355);
  });

  test("leave what lies under them to whoever aims at it", async ({ page }) => {
    await pullGuide(page, "left", { x: 200, y: 60 });
    await pullGuide(page, "left", { x: 420, y: 60 });
    await clickCanvas(page, { x: 600, y: 400 });

    // The guide is what a press on its line takes, and a second one goes through it. Beside it the panel is.
    await clickCanvas(page, { x: 200, y: 250 });
    await expect(property(page, "Position X")).toHaveValue("200");
    expect(await readSelection(page)).toEqual([]);
    await page.waitForTimeout(600);
    await clickCanvas(page, { x: 200, y: 250 });
    expect(await readSelection(page)).toEqual(["Panel"]);
    await page.keyboard.press("Escape");
    await clickCanvas(page, { x: 210, y: 250 });
    expect(await readSelection(page)).toEqual(["Panel"]);

    // What is selected is dragged by its middle, though a guide runs over that.
    await dragCanvas(page, { x: 200, y: 200 }, { x: 200, y: 150 });
    expect((await readTextDraw(page, "Panel")).position.y).toBe(50);
    expect(await readGuides(page)).toEqual(["x 200", "x 420"]);

    // Zoomed out, the icon is too small to be pressed beside its guide.
    for (let step = 0; step < 4; step++) {
      await page.keyboard.press("ControlOrMeta+-");
    }

    await clickCanvas(page, { x: 420, y: 220 });
    expect(await readSelection(page)).toEqual(["Icon"]);
  });

  test("are there again after a reload and in a duplicate, which is moved without the first", async ({ page }) => {
    await showUnits(page);
    await pullGuide(page, "left", { x: 360, y: 60 });
    await pullGuide(page, "top", { x: 350, y: 60 });
    await waitUntilSaved(page);
    await page.reload();
    await expect.poll(() => readGuides(page)).toEqual(["x 360", "y 60"]);

    await pickFromDocumentMenu(page, /^Duplicate/);
    await expect(toast(page, /^Duplicated as/)).toBeVisible();
    expect(await readGuides(page)).toEqual(["x 360", "y 60"]);
    await page.keyboard.press("Escape");
    await dragCanvas(page, { x: 360, y: 30 }, { x: 330, y: 40 });
    await waitUntilSaved(page);
    await page.reload();
    await expect.poll(() => readGuides(page)).toEqual(["x 330", "y 60"]);
  });

  test("are in neither the Pawn code nor the text, and are not counted among the TextDraws", async ({ page }) => {
    await openText(page);

    const text = await readText(page);

    await openPawn(page);

    const pawn = await readPawn(page);

    expect(pawn).toContain("Panel");
    await pullGuide(page, "left", { x: 360, y: 60 });
    await pullGuide(page, "top", { x: 350, y: 60 });
    await page.waitForTimeout(400);
    expect(await readPawn(page)).toBe(pawn);
    await page.getByRole("tab", { name: "Text", exact: true }).click();
    expect(await readText(page)).toBe(text);
    await expect(page.getByRole("status").filter({ hasText: "TextDraws" })).toHaveText("2 TextDraws");

    await pickFromDocumentMenu(page, /^Export to Pawn/);
    await expect(page.getByRole("dialog", { name: "Export to Pawn" })).not.toContainText(/guide/i);
  });

  test("are shown again by an undo that takes one back while they are hidden, which says so", async ({ page }) => {
    await pullGuide(page, "left", { x: 360, y: 60 });
    await page.keyboard.press("Shift+g");
    await page.keyboard.press("ControlOrMeta+z");

    expect(await readGuides(page)).toEqual([]);
    await expect(toast(page, "The guides show again. The step that was undone changed one of them.")).toBeVisible();
    expect(await page.evaluate("window.__SATD__.view.getState().options.guides")).toBe(true);
  });

  test("are made at a place that is typed with the keyboard alone, listed to go to, and removed in one go", async ({ page }) => {
    await page.getByRole("button", { name: "View", exact: true }).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.type("New h");
    await page.keyboard.press("Enter");
    await expect(menuField(page)).toBeFocused();
    await expect(menuField(page)).toHaveAccessibleName("New horizontal guide");
    await page.keyboard.type("120");
    await expect(activeRow(page)).toHaveAccessibleName("Put it at 120");
    await expect.poll(() => page.evaluate("window.__SATD__.guide.getState().moved?.position")).toBe(120);
    await page.keyboard.press("Enter");
    await expect.poll(() => readGuides(page)).toEqual(["y 120"]);
    expect(await page.evaluate("window.__SATD__.guide.getState().moved")).toBeNull();

    await openMenu(page);
    await page.keyboard.type("new vertical guide 320");
    await page.keyboard.press("Enter");
    await expect.poll(() => readGuides(page)).toEqual(["y 120", "x 320"]);

    await openMenu(page);
    await page.keyboard.type("horizontal guide at 120");
    await expect(menuRow(page, /^Horizontal guide at 120/)).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(property(page, "Position Y")).toHaveValue("120");
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("ArrowDown");
    expect(await readGuides(page)).toEqual(["y 121", "x 320"]);

    await openMenu(page);
    await page.keyboard.type("remove all guides");
    await page.keyboard.press("Enter");
    await expect.poll(() => readGuides(page)).toEqual([]);
    await page.keyboard.press("ControlOrMeta+z");
    expect(await readGuides(page)).toEqual(["y 121", "x 320"]);
  });

  test("render nothing around the canvas as one of a hundred is dragged over 2,304 TextDraws, and the panels follow once it ends", async ({ page }) => {
    await setTextDraws(page, Array.from({ length: 2304 }, (_, index) => ({ name: `td${index}`, text: `T${index}`, scope: index < 2048 ? 0 as const : 1 as const, position: { x: index % 48 * 13, y: Math.floor(index / 48) * 9 }, letterSize: { x: 0.2, y: 0.8 } })));
    await page.getByRole("application", { name: "Canvas" }).focus();

    // The file of a project is the quickest way to a hundred of them.
    const text = JSON.stringify({
      version: 1,
      document: createDocument({ name: "Many", textdraws: Array.from({ length: 2304 }, (_, index) => createTextDraw({ id: `td${index}`, name: `td${index}`, text: `T${index}`, scope: index < 2048 ? 0 : 1, position: { x: index % 48 * 13, y: Math.floor(index / 48) * 9 }, letterSize: { x: 0.2, y: 0.8 } })) }),
      editor: { screen: { width: 640, height: 448 }, guides: Array.from({ length: 100 }, (_, index) => ({ axis: index % 2 === 0 ? "x" : "y", position: 3 + index * 4 })) },
    });

    await page.evaluate(`(() => {
      const transfer = new DataTransfer();

      transfer.items.add(new File([${JSON.stringify(text)}], "many.satd.json", { type: "application/json" }));
      window.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: transfer }));
    })()`);
    await expect.poll(async () => (await readGuides(page)).length).toBe(100);
    await waitUntilSaved(page);
    await showUnits(page);
    await pullGuide(page, "left", { x: 500, y: 430 }, { holds: true });
    await page.evaluate(`(() => {
      window.__changed__ = 0;
      window.__observer__ = new MutationObserver(records => { window.__changed__ += records.length; });
      document.querySelectorAll("[data-area=layers], [data-area=properties], [role=banner]").forEach(area => window.__observer__.observe(area, { subtree: true, childList: true, attributes: true, characterData: true }));
    })()`);

    const middle = await canvasToWindow(page, { x: 300, y: 430 });

    await page.mouse.move(middle.x, middle.y, { steps: 30 });
    expect(await page.evaluate("window.__changed__")).toBe(0);
    await page.mouse.up();
    await expect(property(page, "Position X")).toHaveValue(/^300/);
    expect(await readGuides(page)).toHaveLength(101);
  });
});

test.describe("the guides, in a file", () => {
  test("come back from it, and a file of before there were guides opens with none", async ({ page }, testInfo) => {
    await withoutFilePickers(page);
    await openEditor(page);
    await setTextDraws(page, HUD);
    await page.getByRole("application", { name: "Canvas" }).focus();

    const [bare] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("ControlOrMeta+s")]);

    await bare.saveAs(testInfo.outputPath("bare.satd.json"));
    expect(await readFile(testInfo.outputPath("bare.satd.json"), "utf8")).not.toContain("guides");

    await pullGuide(page, "left", { x: 360, y: 60 });
    await pullGuide(page, "top", { x: 350, y: 60 });

    const [guided] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("ControlOrMeta+s")]);

    await guided.saveAs(testInfo.outputPath("guided.satd.json"));

    const saved = JSON.parse(await readFile(testInfo.outputPath("guided.satd.json"), "utf8")) as { document: object; editor: { guides: unknown } };

    expect(saved.editor.guides).toEqual([{ axis: "x", position: 360 }, { axis: "y", position: 60 }]);
    expect(Object.keys(saved.document)).toEqual(["version", "name", "textdraws"]);

    const open = async (name: string): Promise<void> => {
      const [chooser] = await Promise.all([page.waitForEvent("filechooser"), pickFromDocumentMenu(page, /^Open file/)]);
      const { version, document, editor } = JSON.parse(await readFile(testInfo.outputPath(name), "utf8")) as { version: number; document: object; editor: object };

      // Without the id of the project it is a file of another one, as from another computer.
      await chooser.setFiles({ name, mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ version, document: { ...document, name }, editor })) });
      await expect(page.getByRole("button", { name: `Document ${name}` })).toBeVisible();
    };

    await open("bare.satd.json");
    expect(await readGuides(page)).toEqual([]);
    await open("guided.satd.json");
    expect(await readGuides(page)).toEqual(["x 360", "y 60"]);
  });

  test("are as many as were saved where one lies on another, and the project is as its file has it", async ({ page }) => {
    await withoutFilePickers(page);
    await openEditor(page);
    await pullGuide(page, "left", { x: 360, y: 60 });
    await pullGuide(page, "left", { x: 400, y: 60 });
    await dragCanvas(page, { x: 400, y: 30 }, { x: 360, y: 30 });
    expect(await readGuides(page)).toEqual(["x 360", "x 360"]);

    await Promise.all([page.waitForEvent("download"), page.keyboard.press("ControlOrMeta+s")]);
    await waitUntilSaved(page);
    await page.reload();
    await expect.poll(() => readGuides(page)).toEqual(["x 360", "x 360"]);
    await expect(saveStatus(page)).toHaveText("Saved to Untitled.satd.json");
  });
});
