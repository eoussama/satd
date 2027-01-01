import type { Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { addTextDraw, canvasToWindow, layer, layerAction, readSelection, readSteps, readTextDraws, setTextDraws } from "./helpers/document.helper.ts";
import { readPixels, waitForDrawing } from "./helpers/pixels.helper.ts";
import { readStage } from "./helpers/stores.helper.ts";



// How tall a row of the list is, in CSS pixels: LAYER_ROW_HEIGHT.
const ROW = 28;

/**
 * @description
 * Read the names of the rows of the list, from its top
 *
 * @param page - The page the editor is on
 * @returns The name of the TextDraw of each row
 */
async function names(page: Page): Promise<Array<string>> {
  return page.getByRole("treeitem").evaluateAll(rows => rows.map(row => row.querySelector("[data-layer-name]")?.textContent ?? ""));
}

/**
 * @description
 * Drag a row of the list to a gap between two rows, with the mouse, and hold it there
 *
 * @param page - The page the editor is on
 * @param name - The name of the TextDraw of the row
 * @param gap - The gap to drag it to: the number of rows above it, the heads of the scopes included
 * @returns A promise that settles once the mouse is over the gap, with its button still down
 */
async function dragTo(page: Page, name: string, gap: number): Promise<void> {
  const list = (await page.getByRole("tree", { name: "Layers" }).boundingBox())!;
  const row = (await layer(page, name).boundingBox())!;

  await page.mouse.move(row.x + 60, row.y + row.height / 2);
  await page.mouse.down();
  await page.mouse.move(row.x + 60, list.y + gap * ROW, { steps: 8 });
}

/**
 * @description
 * Read the color of the pixel of a canvas of the stage at a place of the game's canvas
 *
 * @param page - The page the editor is on
 * @param layerName - Which canvas to read
 * @param x - The place across the game's canvas, in canvas units
 * @param y - The place down the game's canvas, in canvas units
 * @returns The red, green, blue and alpha of the pixel
 */
async function pixelAt(page: Page, layerName: "content" | "overlay", x: number, y: number): Promise<Array<number>> {
  const stage = await readStage(page);
  const place = await canvasToWindow(page, { x, y });

  return readPixels(page, layerName, { x: Math.round(place.x - stage.x), y: Math.round(place.y - stage.y), width: 1, height: 1 });
}

/**
 * @description
 * Fill the document with as many TextDraws as a server holds, 2048 global ones and 256 of a player's own,
 * named T0 to T2303 in the order a script creates them
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once the document holds them
 */
async function fill(page: Page): Promise<void> {
  await page.evaluate(`(() => {
    const textdraws = Array.from({ length: 2304 }, (_, index) => ({
      id: "t" + index,
      name: "T" + index,
      scope: index < 2048 ? 0 : 1,
      text: "Row " + index,
      position: { x: index % 640, y: index % 448 },
      letterSize: { x: Math.fround(0.48), y: Math.fround(1.12) },
      textSize: { x: 1280, y: 1280 },
      alignment: 1,
      color: 0xE1E1E1FF,
      useBox: false,
      boxColor: 0x80808080,
      shadow: 2,
      outline: 0,
      backgroundColor: 0x000000FF,
      font: 1,
      proportional: true,
      selectable: false,
      preview: { model: 0, rotation: { x: 0, y: 0, z: 0 }, zoom: 1, vehicleColors: [-1, -1] },
    }));

    window.__SATD__.document.getState().change("Fill", document => ({ ...document, textdraws }));
  })()`);
}

test.describe("the layers", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("status")).toBeVisible();
  });

  test("say that there is no TextDraw yet in an empty document", async ({ page }) => {
    await expect(page.getByRole("complementary", { name: "Layers" }).getByText("No TextDraws yet")).toBeVisible();
  });

  test("list the TextDraws as the game stacks them: the one created last on top, under the head of its scope", async ({ page }) => {
    await addTextDraw(page, "Text");
    await addTextDraw(page, "Box");
    await addTextDraw(page, "Sprite");

    expect(await names(page)).toEqual(["TextDraw3", "TextDraw2", "TextDraw1"]);
    await expect(page.getByRole("tree", { name: "Layers" })).toContainText("Per-player0 / 256");
    await expect(page.getByRole("tree", { name: "Layers" })).toContainText("Global3 / 2048");
    await expect(layer(page, "TextDraw3")).toContainText("hud:radardisc");
  });

  test("select with a click, add with Control or Command, and stretch with Shift", async ({ page }) => {
    for (let count = 0; count < 4; count++) {
      await addTextDraw(page, "Text");
    }

    await layer(page, "TextDraw1").click();

    expect(await readSelection(page)).toEqual(["TextDraw1"]);
    await expect(layer(page, "TextDraw1")).toHaveAttribute("aria-selected", "true");

    await layer(page, "TextDraw3").click({ modifiers: ["ControlOrMeta"] });

    expect(await readSelection(page)).toEqual(["TextDraw1", "TextDraw3"]);

    await layer(page, "TextDraw4").click();
    await layer(page, "TextDraw2").click({ modifiers: ["Shift"] });

    expect(await readSelection(page)).toEqual(["TextDraw4", "TextDraw3", "TextDraw2"]);
    await expect(page.getByRole("status")).toHaveText("4 TextDraws, 3 selected");
  });

  test("nudge what was clicked with all four arrow keys, by the big step with Shift, and keep it selected", async ({ page }) => {
    await setTextDraws(page, ["A", "B", "C"].map((name, index) => ({ name, position: { x: 100 + index * 100, y: 100 } })));
    await layer(page, "B").click();

    for (const key of ["ArrowDown", "ArrowDown", "ArrowRight", "ArrowUp", "Shift+ArrowDown", "ArrowLeft", "ArrowLeft"]) {
      await page.keyboard.press(key);
    }

    expect(await readSelection(page)).toEqual(["B"]);
    expect((await readTextDraws(page)).map(({ position }) => position)).toEqual([{ x: 100, y: 100 }, { x: 199, y: 111 }, { x: 300, y: 100 }]);
    await expect(page.getByRole("tree", { name: "Layers" })).toBeFocused();
  });

  test("move through the list with the arrow keys, and take the shortcuts of the editor", async ({ page }) => {
    for (let count = 0; count < 3; count++) {
      await addTextDraw(page, "Text");
    }

    // With the keyboard: a click would leave the arrow keys to the canvas.
    await layer(page, "TextDraw3").click();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("ArrowDown");

    expect(await readSelection(page)).toEqual(["TextDraw2"]);

    await page.keyboard.press("Shift+ArrowDown");

    expect(await readSelection(page)).toEqual(["TextDraw2", "TextDraw1"]);

    await page.keyboard.press("Home");

    expect(await readSelection(page)).toEqual(["TextDraw3"]);

    await page.keyboard.press("Delete");

    expect(await names(page)).toEqual(["TextDraw2", "TextDraw1"]);

    await page.keyboard.press("ControlOrMeta+z");

    expect(await names(page)).toEqual(["TextDraw3", "TextDraw2", "TextDraw1"]);

    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("ControlOrMeta+d");

    await expect(page.getByRole("status")).toHaveText("6 TextDraws, 3 selected");
  });

  test("rename a TextDraw with F2, in its row, as one step", async ({ page }) => {
    await addTextDraw(page, "Text");
    await layer(page, "TextDraw1").click();
    await page.keyboard.press("F2");

    const field = page.getByRole("textbox", { name: "TextDraw name" });

    await expect(field).toBeFocused();
    await expect(field).toHaveValue("TextDraw1");

    await page.keyboard.type("Speed");
    await page.keyboard.press("Enter");

    await expect(field).toBeHidden();
    await expect(layer(page, "Speed")).toBeVisible();
    await expect(page.getByRole("tree", { name: "Layers" })).toBeFocused();
    expect((await readTextDraws(page))[0]!.name).toBe("Speed");

    await page.keyboard.press("ControlOrMeta+z");

    await expect(layer(page, "TextDraw1")).toBeVisible();
  });

  test("stay where they are as one that shows in part is pressed, so that a double click renames that one", async ({ page }) => {
    await setTextDraws(page, Array.from({ length: 60 }, (_, index) => ({ name: `t${index}` })));

    const scroller = page.getByRole("tree", { name: "Layers" }).locator("..");
    const { x, y, height } = (await scroller.boundingBox())!;
    const readTop = async (): Promise<number> => scroller.evaluate(element => element.scrollTop);

    // The last row in view shows 8 pixels of itself.
    await scroller.evaluate((element, place) => element.scrollTo(0, place), 15 * ROW + 8 - height % ROW);

    const top = await readTop();
    const place = { x: x + 90, y: y + height - 4 };
    const readName = async (): Promise<string> => page.getByRole("treeitem").evaluateAll((rows, down) => {
      return rows.find(row => row.getBoundingClientRect().top < down && row.getBoundingClientRect().bottom > down)?.querySelector("[data-layer-name]")?.textContent ?? "";
    }, place.y);

    // The rows that come into view are drawn a moment after the list was scrolled.
    await expect.poll(readName).not.toBe("");

    const name = await readName();

    await page.mouse.move(place.x, place.y);
    await page.mouse.down();
    await expect.poll(() => readSelection(page)).toEqual([name]);
    expect(await readTop()).toBe(top);
    await page.mouse.up();
    await page.mouse.dblclick(place.x, place.y);
    await expect(page.getByRole("textbox", { name: "TextDraw name" })).toHaveValue(name);
  });

  test("rename a TextDraw with a double click, and refuse the name of another and one no Pawn variable can have", async ({ page }) => {
    await addTextDraw(page, "Text");
    await addTextDraw(page, "Text");
    await layer(page, "TextDraw2").dblclick();

    const field = page.getByRole("textbox", { name: "TextDraw name" });

    await page.keyboard.type("TextDraw1");

    await expect(field).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByRole("alert")).toHaveText("Another TextDraw is named TextDraw1.");

    await page.keyboard.press("Enter");

    await expect(field).toBeVisible();

    await field.fill("My speed");
    await expect(page.getByRole("alert")).toContainText("A name has letters, digits, _ and @");
    await page.keyboard.press("Enter");
    await expect(field).toBeVisible();

    await page.keyboard.press("Escape");

    await expect(field).toBeHidden();
    expect((await readTextDraws(page)).map(textdraw => textdraw.name)).toEqual(["TextDraw1", "TextDraw2"]);
    expect(await readSteps(page)).toBe(2);
  });

  test("rename from the menu of a row, whose field keeps the focus when the menu closes", async ({ page }) => {
    await addTextDraw(page, "Text");
    await layer(page, "TextDraw1").click({ button: "right" });
    await page.getByRole("menuitem", { name: /^Rename/ }).click();

    const field = page.getByRole("textbox", { name: "TextDraw name" });

    await expect(field).toBeFocused();

    await page.keyboard.type("Score");
    await page.keyboard.press("Enter");

    await expect(layer(page, "Score")).toBeVisible();
  });

  test("reorder by a drag, as one step, with a line that shows where the row goes", async ({ page }) => {
    for (let count = 0; count < 3; count++) {
      await addTextDraw(page, "Text");
    }

    // The rows are the two heads, then TextDraw3, TextDraw2 and TextDraw1. The gap under the second head is the top of its scope.
    const steps = await readSteps(page);

    await dragTo(page, "TextDraw1", 2);

    await expect(page.locator("[data-drop-line]")).toBeVisible();

    await page.mouse.up();

    expect(await names(page)).toEqual(["TextDraw1", "TextDraw3", "TextDraw2"]);
    expect((await readTextDraws(page)).map(textdraw => textdraw.name)).toEqual(["TextDraw2", "TextDraw3", "TextDraw1"]);
    expect(await readSteps(page)).toBe(steps + 1);
    await expect(page.locator("[data-drop-line]")).toBeHidden();

    await page.getByRole("button", { name: "Undo" }).hover();
    await expect(page.getByText(/^Undo Reorder/)).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();

    expect(await names(page)).toEqual(["TextDraw3", "TextDraw2", "TextDraw1"]);
  });

  test("have the keys in the list after a drag that went over the search, which Safari would give them to", async ({ page }) => {
    await addTextDraw(page, "Text");
    await addTextDraw(page, "Text");
    await dragTo(page, "TextDraw1", 3);

    const search = (await page.getByRole("searchbox", { name: "Find a layer" }).boundingBox())!;

    await page.mouse.move(search.x + 60, search.y + search.height / 2, { steps: 12 });
    await page.mouse.up();

    await expect(page.getByRole("tree", { name: "Layers" })).toBeFocused();
  });

  test("give a row dragged under the other head the other scope, and say so before the drop", async ({ page }) => {
    await addTextDraw(page, "Text");
    await addTextDraw(page, "Text");
    await dragTo(page, "TextDraw1", 1);

    await expect(page.locator("[data-drop-line]")).toHaveText("Make per-player");

    await page.mouse.up();

    const [, moved] = await readTextDraws(page);

    expect(moved).toMatchObject({ name: "TextDraw1", scope: 1 });
    expect(await names(page)).toEqual(["TextDraw1", "TextDraw2"]);
    await expect(page.getByRole("tree", { name: "Layers" })).toContainText("Per-player1 / 256");

    await page.getByRole("button", { name: "Undo" }).hover();
    await expect(page.getByText(/^Undo Move to per-player/)).toBeVisible();
  });

  test("mark what players can click, and have a lock and an eye in every row that say what they do and with which keys", async ({ page }) => {
    await setTextDraws(page, [{ name: "Buy", text: "BUY", selectable: true, textSize: { x: 100, y: 20 } }, { name: "Price", text: "$100" }]);

    const mark = layer(page, "Buy").locator("[data-slot=click-mark]");

    await expect(layer(page, "Price").locator("[data-slot=click-mark]")).toHaveCount(0);
    await expect(layer(page, "Buy")).toHaveAccessibleName("Buy BUY, Text, players can click it");
    await mark.hover();
    await expect(page.locator("[data-slot=tooltip-content]")).toHaveText("Players can click it");

    // It is no button: a press on it is one on the row.
    await mark.click();
    expect(await readSelection(page)).toEqual(["Buy"]);

    for (const [action, hint] of [["lock", /^Lock(Ctrl\+Shift\+L|⇧⌘L)$/], ["hide", /^Hide(Ctrl\+Shift\+H|⇧⌘H)$/]] as const) {
      await expect(layerAction(page, "Price", action)).toHaveCSS("opacity", "1");
      await layerAction(page, "Price", action).hover();
      await expect(page.locator("[data-slot=tooltip-content]")).toHaveText(hint);
    }

    await layerAction(page, "Price", "lock").click();
    await expect(layer(page, "Price")).toHaveAttribute("data-locked", "true");
    expect(await readSelection(page)).toEqual(["Buy"]);
  });

  test("hide a whole scope with the button over it, on the canvas too, and leave what is selected and the other scope alone", async ({ page }) => {
    await addTextDraw(page, "Text");
    await addTextDraw(page, "Box");
    await page.evaluate("window.__SATD__.document.getState().change('Scope', document => ({ ...document, textdraws: document.textdraws.map((textdraw, index) => index === 0 ? { ...textdraw, scope: 1 } : textdraw) }))");

    const list = page.getByRole("tree", { name: "Layers" });
    const button = list.locator("[data-scope='0'] [data-row-action=hide-scope]");
    const selected = await list.getByRole("treeitem", { selected: true }).count();

    await button.click();

    await expect(button).toHaveAttribute("data-shown", "true");
    await expect(list.locator("[role=treeitem][data-hidden]")).toHaveCount(1);
    await expect(list.getByRole("treeitem", { selected: true })).toHaveCount(selected);
    await expect(list.locator("[data-scope='1'] [data-row-action=hide-scope]")).not.toHaveAttribute("data-shown");

    await button.click();

    await expect(list.locator("[role=treeitem][data-hidden]")).toHaveCount(0);
  });

  test("give a drag up on Escape, and keep what was selected", async ({ page }) => {
    await addTextDraw(page, "Text");
    await addTextDraw(page, "Text");

    const steps = await readSteps(page);

    await dragTo(page, "TextDraw1", 2);
    await page.keyboard.press("Escape");
    await page.mouse.up();

    expect(await names(page)).toEqual(["TextDraw2", "TextDraw1"]);
    expect(await readSteps(page)).toBe(steps);
    expect(await readSelection(page)).toEqual(["TextDraw1"]);
  });

  test("do what the menu of a row offers: to the front, to the back, the other scope, duplicate and delete", async ({ page }) => {
    for (let count = 0; count < 3; count++) {
      await addTextDraw(page, "Text");
    }

    await layer(page, "TextDraw1").click({ button: "right" });

    expect(await readSelection(page)).toEqual(["TextDraw1"]);

    await page.getByRole("menuitem", { name: "Order" }).click();
    await page.getByRole("menuitem", { name: /^Bring to front/ }).click();

    expect(await names(page)).toEqual(["TextDraw1", "TextDraw3", "TextDraw2"]);

    await layer(page, "TextDraw3").click({ button: "right" });
    await page.getByRole("menuitem", { name: "Order" }).click();
    await page.getByRole("menuitem", { name: /^Send to back/ }).click();

    expect(await names(page)).toEqual(["TextDraw1", "TextDraw2", "TextDraw3"]);

    await layer(page, "TextDraw2").click({ button: "right" });
    await page.getByRole("menuitem", { name: "Make per-player" }).click();

    expect((await readTextDraws(page)).find(textdraw => textdraw.name === "TextDraw2")?.scope).toBe(1);
    expect(await names(page)).toEqual(["TextDraw2", "TextDraw1", "TextDraw3"]);

    await layer(page, "TextDraw2").click({ button: "right" });
    await page.getByRole("menuitem", { name: /^Duplicate/ }).click();

    await expect(page.getByRole("status")).toHaveText("4 TextDraws, 1 selected");

    await layer(page, "TextDraw4").click({ button: "right" });
    await page.getByRole("menuitem", { name: /^Delete/ }).click();

    await expect(page.getByRole("status")).toHaveText("3 TextDraws");
  });

  test("bring to the front and send to the back with their keys", async ({ page }) => {
    for (let count = 0; count < 3; count++) {
      await addTextDraw(page, "Text");
    }

    await layer(page, "TextDraw1").click();
    await page.keyboard.press("]");

    expect(await names(page)).toEqual(["TextDraw1", "TextDraw3", "TextDraw2"]);

    await page.keyboard.press("[");

    expect(await names(page)).toEqual(["TextDraw3", "TextDraw2", "TextDraw1"]);
  });

  test("hide a TextDraw in the editor, which the canvas then leaves out, and show it again", async ({ page }) => {
    await addTextDraw(page, "Sprite");

    const [sprite] = await readTextDraws(page);
    const { x, y } = sprite!.position;
    const drawn = await pixelAt(page, "content", x, y);

    // The corner of the sprite is on its outline, which is not the black of the game's screen.
    expect(drawn.slice(0, 3)).not.toEqual([0, 0, 0]);

    await layer(page, "TextDraw1").hover();
    await layerAction(page, "TextDraw1", "hide").click();
    await page.mouse.move(600, 500);

    await expect(layer(page, "TextDraw1")).toHaveAccessibleName(/, hidden$/);
    expect((await pixelAt(page, "content", x, y)).slice(0, 3)).toEqual([0, 0, 0]);
    expect((await readTextDraws(page))).toHaveLength(1);
    expect(await readSteps(page)).toBe(1);

    await layer(page, "TextDraw1").click();
    await page.keyboard.press("ControlOrMeta+Shift+h");
    await page.mouse.move(600, 500);

    expect(await pixelAt(page, "content", x, y)).toEqual(drawn);
  });

  test("light the row of the TextDraw the pointer is over on the canvas, and frame on the canvas the one whose row it is over", async ({ page }) => {
    await addTextDraw(page, "Sprite");
    await page.keyboard.press("Escape");

    const [sprite] = await readTextDraws(page);
    const middle = await canvasToWindow(page, { x: sprite!.position.x + 32, y: sprite!.position.y + 32 });

    await page.mouse.move(middle.x, middle.y);

    await expect(layer(page, "TextDraw1")).toHaveAttribute("data-hovered", "true");

    await page.mouse.move(middle.x + 300, middle.y + 200);

    await expect(layer(page, "TextDraw1")).not.toHaveAttribute("data-hovered");
    expect((await pixelAt(page, "overlay", sprite!.position.x, sprite!.position.y))[3]).toBe(0);

    await layer(page, "TextDraw1").hover();
    await waitForDrawing(page);

    // The frame is drawn in the accent, which is opaque, on the corner of the sprite.
    expect((await pixelAt(page, "overlay", sprite!.position.x, sprite!.position.y))[3]).toBe(255);
  });

  test("lock a TextDraw in the editor, which the pointer then leaves alone on the canvas, and unlock it", async ({ page }) => {
    await addTextDraw(page, "Sprite");

    const [sprite] = await readTextDraws(page);
    const middle = await canvasToWindow(page, { x: sprite!.position.x + 32, y: sprite!.position.y + 32 });

    await layer(page, "TextDraw1").hover();
    await layerAction(page, "TextDraw1", "lock").click();
    await page.mouse.move(middle.x, middle.y);
    await page.mouse.move(middle.x + 2, middle.y + 2);

    await expect(layer(page, "TextDraw1")).toHaveAttribute("data-locked", "true");
    await expect(layer(page, "TextDraw1")).not.toHaveAttribute("data-hovered");

    await layer(page, "TextDraw1").click({ button: "right" });
    await page.getByRole("menuitem", { name: /^Unlock/ }).click();
    await page.mouse.move(middle.x, middle.y);
    await page.mouse.move(middle.x + 2, middle.y + 2);

    await expect(layer(page, "TextDraw1")).toHaveAttribute("data-hovered", "true");
  });

  test("scroll under a row that is held near the bottom of the list, and move it to where it is dropped", async ({ page }) => {
    await fill(page);

    // The list lies in what scrolls it.
    const list = page.getByRole("tree", { name: "Layers" }).locator("..");
    const box = (await list.boundingBox())!;
    const row = (await layer(page, "T2303").boundingBox())!;

    await page.mouse.move(row.x + 60, row.y + row.height / 2);
    await page.mouse.down();
    await page.mouse.move(row.x + 60, box.y + box.height - 6, { steps: 8 });

    // The pointer rests there, and the list goes on scrolling under it.
    await expect.poll(() => list.evaluate(element => element.scrollTop)).toBeGreaterThan(1400);

    await page.mouse.move(row.x + 60, box.y + box.height / 2, { steps: 4 });

    const rested = await list.evaluate(element => element.scrollTop);

    await waitForDrawing(page);

    expect(await list.evaluate(element => element.scrollTop)).toBe(rested);
    await expect(list.locator("[data-drop-line]")).toBeVisible();

    await page.mouse.up();

    const moved = (await readTextDraws(page)).findIndex(textdraw => textdraw.name === "T2303");

    expect(moved).toBeLessThan(2303 - 50);
    expect(moved).toBeGreaterThanOrEqual(2048);
    expect(await readSteps(page)).toBe(2);
  });

  test("stay instant with as many TextDraws as a server holds, of which only the rows in view are rendered", async ({ page }) => {
    await fill(page);

    const list = page.getByRole("tree", { name: "Layers" });

    await expect(page.getByRole("status")).toHaveText("2304 TextDraws");
    await expect(list).toContainText("Per-player256 / 256");
    await expect(layer(page, "T2303")).toBeVisible();
    expect(await page.getByRole("treeitem").count()).toBeLessThan(60);

    // The whole list is scrolled through, and each place shows its rows within a frame or two.
    const started = Date.now();

    for (const top of [20000, 40000, 70000]) {
      await list.locator("..").evaluate((element, value) => {
        element.scrollTop = value;
      }, top);
      await waitForDrawing(page);
      expect(await page.getByRole("treeitem").count()).toBeGreaterThan(10);
    }

    await expect(layer(page, "T0")).toBeVisible();
    await expect(list).toContainText("T0 Row 0");
    expect(Date.now() - started).toBeLessThan(2000);

    await layer(page, "T0").click();
    await page.keyboard.press("End");
    await page.keyboard.press("ArrowUp");

    expect(await readSelection(page)).toEqual(["T1"]);
    await expect(page.getByRole("complementary", { name: "Properties" }).getByRole("textbox", { name: "Name", exact: true })).toHaveValue("T1");
  });
});
