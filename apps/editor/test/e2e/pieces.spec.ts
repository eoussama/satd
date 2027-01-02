import type { Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { openPawn, openText, readPawn, readText } from "./helpers/code.helper.ts";
import { canvasText, canvasToWindow, property, readSteps, readTextDraws, tool } from "./helpers/document.helper.ts";
import { groupRow, readNest, readUnits, setNest } from "./helpers/group.helper.ts";
import { menuField, menuRow, openMenu } from "./helpers/menu.helper.ts";
import { pick, readFrame, readPieces } from "./helpers/piece.helper.ts";
import { editOriginal, makePrefab, prefabPicker } from "./helpers/prefab.helper.ts";
import { openEditor, waitUntilSaved } from "./helpers/project.helper.ts";
import { beginProject } from "./helpers/start.helper.ts";
import { clickCanvas, dragCanvas, showUnits } from "./helpers/tool.helper.ts";



/**
 * @description
 * What the picker has that comes ready-made, each as it is told
 */
const READY = ["Rounded rectangle 6 TextDraws", "Rounded button 7 TextDraws", "Frame 4 TextDraws", "Gradient 12 TextDraws", "Progress bar 2 TextDraws", "Radial progress 26 TextDraws", "Window 9 TextDraws"];

/**
 * @description
 * Give the canvas the keys and press one
 *
 * @param page - The page the editor is on
 * @param key - The key
 * @returns A promise that settles once it is pressed
 */
async function pressOnCanvas(page: Page, key: string): Promise<void> {
  await page.getByRole("application", { name: "Canvas" }).focus();
  await page.keyboard.press(key);
}

test.describe("what comes ready-made", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
    await setNest(page, "A", { Card: ["B", "C"] });
    await showUnits(page);
  });

  test("is picked beside the toolbox and drawn like a box, as one step, and selected as one", async ({ page }) => {
    // There is nothing to put yet, so the key opens what picks it.
    await pressOnCanvas(page, "p");
    await expect(prefabPicker(page).locator("[data-slot=put-tile]")).toHaveCount(7);
    expect(await prefabPicker(page).locator("[data-slot=put-tile]").evaluateAll(tiles => tiles.map(tile => tile.getAttribute("aria-label")))).toEqual(READY);
    await expect(prefabPicker(page)).toContainText("7 ready-made");

    await page.keyboard.type("button");
    await expect(prefabPicker(page)).toContainText("1 found");
    await prefabPicker(page).getByRole("button", { name: "Rounded button 7 TextDraws" }).click();
    await expect(prefabPicker(page)).toBeHidden();
    await expect(page.locator("[data-slot=tool-status]")).toContainText("Drag to draw a rounded button.");
    await expect(page.locator("[data-slot=tool-status]")).toContainText("Click for the usual size, Enter for the middle, P to pick another.");

    const before = await readSteps(page);

    await dragCanvas(page, { x: 300, y: 300 }, { x: 420, y: 330 });
    expect(await readUnits(page)).toEqual(["[Rounded button]"]);
    expect(await readFrame(page, "Rounded button")).toEqual([300, 300, 120, 30]);
    expect(await readSteps(page)).toBe(before + 1);
    await expect(page.locator("[data-slot=tool-status]")).toBeHidden();

    await pressOnCanvas(page, "ControlOrMeta+z");
    expect(await readPieces(page)).toEqual([]);

    // It is what the tool puts from then on, and a click puts one of the usual size.
    await page.keyboard.press("p");
    await clickCanvas(page, { x: 100, y: 330 });
    expect(await readFrame(page, "Rounded button")).toEqual([100, 330, 80, 24]);
  });

  test("is gone through with the arrow keys together with the prefabs, and put in the middle with Enter", async ({ page }) => {
    await makePrefab(page, "Card");
    await tool(page, "Prefab").click();
    await expect(prefabPicker(page)).toContainText("7 ready-made, 1 of your own");
    await expect(page.getByRole("searchbox", { name: "Search prefabs" })).toBeFocused();

    // The prefab that was made is what is picked, and stands under the window, which is in a row of its own.
    await page.keyboard.press("ArrowDown");
    await expect(prefabPicker(page).getByRole("button", { name: "Card 2 TextDraws" })).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(prefabPicker(page).getByRole("button", { name: "Window 9 TextDraws" })).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowRight");
    await expect(prefabPicker(page).getByRole("button", { name: "Progress bar 2 TextDraws" })).toBeFocused();
    await page.keyboard.press("Home");
    await expect(prefabPicker(page).getByRole("button", { name: "Rounded rectangle 6 TextDraws" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(prefabPicker(page)).toBeHidden();
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    await page.keyboard.press("Enter");

    expect(await readUnits(page)).toEqual(["[Rounded rectangle]"]);
    await expect(page.locator("[data-slot=tool-status]")).toBeHidden();
  });

  test("goes into the group that was gone into, and into the original of a prefab", async ({ page }) => {
    const inside = await canvasToWindow(page, { x: 100, y: 220 });

    await page.mouse.dblclick(inside.x, inside.y);
    await expect.poll(async () => readUnits(page)).toEqual(["B"]);
    await pick(page, "frame");
    await dragCanvas(page, { x: 70, y: 190 }, { x: 210, y: 250 });
    expect((await readNest(page)).filter(path => path.startsWith("Card/Frame/"))).toHaveLength(4);

    await page.keyboard.press("ControlOrMeta+z");
    await pressOnCanvas(page, "Escape");
    await makePrefab(page, "Card");
    await editOriginal(page, "Card");
    await pick(page, "progress bar");
    await page.keyboard.press("Enter");
    expect(await readNest(page)).toEqual(["B", "C", "Progress bar/bar_back", "Progress bar/bar_fill"]);
  });

  test("is dragged out of the picker, and put from the menu of the canvas and from the command menu", async ({ page }) => {
    await tool(page, "Prefab").click();

    const box = (await prefabPicker(page).getByRole("button", { name: "Gradient 12 TextDraws" }).boundingBox())!;
    const end = await canvasToWindow(page, { x: 400, y: 60 });

    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 8 });
    await expect(page.locator("[data-slot=tool-ghost]")).toHaveText("Gradient");
    await page.mouse.up();
    expect(await readFrame(page, "Gradient")).toEqual([400, 60, 120, 80]);

    await pressOnCanvas(page, "Escape");

    const place = await canvasToWindow(page, { x: 200, y: 400 });

    await page.mouse.click(place.x, place.y, { button: "right" });
    await page.getByRole("menuitem", { name: "New" }).hover();
    await page.getByRole("menuitem", { name: "Prefab" }).hover();
    await page.getByRole("menuitem", { name: "Progress bar" }).click();
    // The middle of it is where the menu was opened.
    expect(await readFrame(page, "Progress bar")).toEqual([140, 395, 120, 10]);

    await openMenu(page);
    await menuField(page).fill("dialog");
    await menuRow(page, /^Window,/).first().click();
    expect((await readPieces(page)).map(({ kind }) => kind)).toEqual(["gradient", "bar", "window"]);
  });

  test("has its settings in the properties, which follow the text of a button that is typed on the canvas as it is put there", async ({ page }) => {
    await pick(page, "rounded button");
    await dragCanvas(page, { x: 300, y: 300 }, { x: 420, y: 330 });
    await expect(canvasText(page)).toBeFocused();
    await page.keyboard.type("Buy");
    await expect(property(page, "Text")).toHaveValue("Buy");
    await page.keyboard.press("Escape");
    expect(await readPieces(page)).toMatchObject([{ values: { text: "Buy" } }]);

    const section = page.getByRole("region", { name: "Rounded button" });

    await expect(section).toContainText("7 TextDraws");
    await property(page, "Corner").fill("0");
    await page.keyboard.press("Enter");
    await expect(section).toContainText("2 TextDraws");

    // What was typed is one step, and so is each change after it.
    const steps = await readSteps(page);

    await pressOnCanvas(page, "ControlOrMeta+z");
    await expect(section).toContainText("7 TextDraws");
    await page.keyboard.press("ControlOrMeta+z");
    await expect(property(page, "Text")).toHaveValue("Button");
    expect(await readSteps(page)).toBe(steps - 2);
    await page.keyboard.press("ControlOrMeta+Shift+z");

    // A part that is changed by itself keeps that, whatever is set on the whole. One goes into it beside its words, and takes the one that is meant then.
    const label = await canvasToWindow(page, { x: 360, y: 315 });
    const ground = await canvasToWindow(page, { x: 310, y: 315 });

    await page.mouse.dblclick(ground.x, ground.y);
    await page.mouse.click(label.x, label.y);
    expect(await readUnits(page)).toEqual(["button_label"]);
    await expect(page.getByRole("heading", { name: "In a rounded button" })).toBeVisible();
    await property(page, "Outline size").fill("1");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("list", { name: "Changed by hand" })).toHaveText("button_labelOutline");

    await page.mouse.click(label.x, label.y + 200);
    await page.mouse.click(label.x, label.y);
    await expect(section.getByRole("list", { name: "Changed by hand" })).toHaveText("button_labelOutline");
    await section.getByRole("button", { name: "Put back what was changed" }).click();
    await expect(section.getByRole("list", { name: "Changed by hand" })).toBeHidden();
  });

  test("goes from a few dots to a smooth ring by dragging along the stops, as one step that Escape gives up", async ({ page }) => {
    await pick(page, "radial progress");
    await dragCanvas(page, { x: 200, y: 300 }, { x: 300, y: 310 });

    const slider = page.getByRole("slider", { name: "Dots" });
    const box = (await slider.boundingBox())!;
    const [y, first, last] = [box.y + box.height / 2, box.x + 8, box.x + box.width - 8];
    const before = await readSteps(page);

    await expect(slider).toHaveAttribute("aria-valuetext", "24");
    await page.mouse.move(first + (last - first) * 4 / 7, y);
    await page.mouse.down();
    await page.mouse.move(last, y, { steps: 6 });
    await expect(slider).toHaveAttribute("aria-valuetext", "Smooth");
    await page.keyboard.press("Escape");
    await expect(slider).toHaveAttribute("aria-valuetext", "24");
    await page.mouse.up();
    expect(await readSteps(page)).toBe(before);

    await page.mouse.move(last, y);
    await page.mouse.down();
    await page.mouse.move(first, y, { steps: 6 });
    await page.mouse.up();
    await expect(slider).toHaveAttribute("aria-valuetext", "8");
    await expect(page.getByText("Takes 9 of the game's 200 sprites.")).toBeVisible();
    expect(await readSteps(page)).toBe(before + 1);

    await slider.press("End");
    await expect(slider).toHaveAttribute("aria-valuetext", "Smooth");
    await page.getByRole("button", { name: "Own", exact: true }).click();
    await property(page, "Own text").fill("Fuel");
    expect(await readPieces(page)).toMatchObject([{ values: { "dots": "smooth", "text": "Fuel", "text-kind": "own" } }]);
  });

  test("is made for the screen that shows, once that has another shape", async ({ page }) => {
    await pick(page, "rounded rectangle");
    await clickCanvas(page, { x: 100, y: 330 });
    await page.evaluate("window.__SATD__.view.getState().setScreen({ width: 1920, height: 1080 })");
    await expect(page.getByText("Made for 10:7, and this screen is 16:9.")).toBeVisible();
    await page.getByRole("button", { name: "Fit to this screen" }).click();
    await expect(page.getByText("Made for")).toBeHidden();
    expect(await readPieces(page)).toMatchObject([{ screen: { width: 1920, height: 1080 } }]);
  });

  test("is laid out anew by what is typed over in the text once its line is left, by the caret or for the canvas", async ({ page }) => {
    await pick(page, "progress");
    await dragCanvas(page, { x: 200, y: 300 }, { x: 320, y: 312 });

    const readWidth = async (): Promise<number> => page.evaluate("Math.round(window.__SATD__.document.getState().history.present.state.textdraws.find(({ part }) => part === 'bar_fill').textSize.x)");
    const wide = await readWidth();
    const field = await openText(page);
    const said = field.locator(".cm-line", { hasText: "piece-settings:" });

    await expect(field).toContainText("piece: bar 1;");
    await expect(field).toContainText("bar_fill {");
    await said.getByText("60", { exact: true }).dblclick();
    await page.keyboard.type("30");
    expect((await readPieces(page))[0]?.values.full).toBe(60);
    await page.keyboard.press("ArrowUp");
    await expect.poll(async () => (await readPieces(page))[0]?.values.full).toBe(30);
    expect(Math.abs(await readWidth() * 2 - wide)).toBeLessThanOrEqual(1);

    // What the setting does not take is told of, and leaves it as it was.
    await said.getByText("30", { exact: true }).dblclick();
    await page.keyboard.type("300");
    await page.keyboard.press("ArrowUp");
    await expect(page.getByRole("complementary", { name: "Text" }).getByRole("button", { name: "1 problem" })).toBeVisible();
    expect((await readPieces(page))[0]?.values.full).toBe(30);

    await said.getByText("300", { exact: true }).dblclick();
    await page.keyboard.type("90");
    await page.getByRole("application", { name: "Canvas" }).focus();
    await expect.poll(async () => (await readPieces(page))[0]?.values.full).toBe(90);
    await expect(property(page, "Full")).toHaveValue("90");
  });

  test("goes back whole where a drag is given up in the middle, by undo as by a window that loses the keys", async ({ page }) => {
    await pick(page, "rounded button");
    await dragCanvas(page, { x: 100, y: 300 }, { x: 200, y: 330 });
    await page.keyboard.press("Escape");

    const before = await readSteps(page);
    const at = await canvasToWindow(page, { x: 150, y: 315 });

    for (const giveUp of [async () => page.keyboard.press("Escape"), async () => page.evaluate("window.dispatchEvent(new Event('blur'))")]) {
      await page.mouse.move(at.x, at.y);
      await page.mouse.down();
      await page.mouse.move(at.x + 60, at.y + 30, { steps: 4 });
      await giveUp();
      await page.mouse.up();

      const [piece] = await readPieces(page);
      const fill: number = await page.evaluate("window.__SATD__.document.getState().history.present.state.textdraws.find(({ part }) => part === 'button_sides').position.x");

      // Wherever it is then, its frame and its parts are in the same place, and all of it was one step at most.
      expect(Math.abs(fill - (piece?.place.x ?? 0))).toBeLessThan(0.01);
      expect(await readSteps(page)).toBeLessThanOrEqual(before + 1);
      await page.evaluate("window.__SATD__.document.getState().undo()");
      await page.evaluate("window.__SATD__.document.getState().redo()");
    }
  });

  test("is kept with the project, and is what it was once the editor is opened again", async ({ page }) => {
    await pick(page, "radial");
    await clickCanvas(page, { x: 100, y: 330 });
    await property(page, "Full").fill("25");
    await page.keyboard.press("Enter");

    const before = await readPieces(page);

    await waitUntilSaved(page);
    await page.reload();
    await expect(tool(page, "Prefab")).toBeVisible();
    await expect.poll(async () => readPieces(page)).toEqual(before);
  });

  test("has corners with names of their own where several are made round at once, and is there once the editor is opened again", async ({ page }) => {
    await pick(page, "rounded rectangle");
    await page.keyboard.press("Enter");
    await property(page, "Corner").fill("0");
    await page.keyboard.press("Enter");
    await pressOnCanvas(page, "ControlOrMeta+d");
    await page.evaluate("window.__SATD__.document.getState().select([], window.__SATD__.document.getState().history.present.state.groups.flatMap(({ id, piece }) => piece === undefined ? [] : [id]))");
    await property(page, "Corner").fill("8");
    await page.keyboard.press("Enter");

    const names = (await readTextDraws(page)).filter(({ name }) => name.startsWith("panel_")).map(({ id }) => id);

    expect(names).toHaveLength(12);
    expect(new Set(names).size).toBe(12);
    await waitUntilSaved(page);
    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    expect((await readPieces(page)).map(({ values }) => values.corner)).toEqual([8, 8]);
  });

  test("tells a script how wide a bar is when it is full, and has the steps of a ring in one array", async ({ page }) => {
    await pick(page, "progress");
    await dragCanvas(page, { x: 200, y: 300 }, { x: 320, y: 312 });
    await pick(page, "radial");
    await clickCanvas(page, { x: 100, y: 330 });
    await openPawn(page);
    await expect.poll(async () => readPawn(page)).toContain("new Text:radial_step[24];");

    const code = await readPawn(page);

    expect(code).toMatch(/\/\/ Progress bar, 60% full\. bar_fill is [\d.]+ wide when it is full\n/);
    expect(code).toContain("// Radial progress, 60% full: 14 of its 24 steps are lit\n");
    expect(code).toMatch(/\/\/ radial_step\[i\] is \S+ while i is below 14, and \S+ from there on\n/);
  });

  test("has the color and the words a chat gave it, which was sent its text and left the lines about the whole, and keeps them as it is set to something else", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await pick(page, "rounded button");
    await page.keyboard.press("Enter");
    await openText(page);
    await expect.poll(async () => readText(page)).toContain("piece: button 1;");

    const text = await readText(page);
    const answer = text.replaceAll("    color: #2F7DEBFF;", "    color: #FF0000FF;").replace("    text: \"Button\";", "    text: \"Buy now\";");

    expect(answer).not.toBe(text);
    await page.getByRole("button", { name: "Code", exact: true }).click();
    await beginProject(page);
    await page.evaluate(`navigator.clipboard.writeText(${JSON.stringify(`Here it is:\n\n\`\`\`text\n${answer}\`\`\`\n`)})`);
    await pressOnCanvas(page, "ControlOrMeta+v");
    await expect.poll(async () => (await readPieces(page)).map(({ values }) => [values.color, values.text])).toEqual([[0xFF0000FF, "Buy now"]]);

    await groupRow(page, "Rounded button").click();
    await property(page, "Corner").fill("2");
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await readTextDraws(page)).filter(({ part }) => part === "button_fill" || part === "button_label").map(({ color, text: words }) => [color, words])).toEqual([[0xFF0000FF, "LD_SPAC:white"], [0xFFFFFFFF, "Buy now"]]);
  });
});
