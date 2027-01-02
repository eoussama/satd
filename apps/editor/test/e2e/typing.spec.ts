import type { Page } from "@playwright/test";

import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";
import { EAlignment } from "@satd/model";

import { openPawn, openText, readPawn, readText } from "./helpers/code.helper.ts";
import { canvasText, canvasToWindow, layer, property, readSelection, readSteps, readTextDraws, setTextDraws, tool } from "./helpers/document.helper.ts";
import { giveFolder, removeFolder, writeGameFolder } from "./helpers/game.helper.ts";
import { readUnits, setNest } from "./helpers/group.helper.ts";
import { beOnSystem, compose, paste } from "./helpers/keyboard.helper.ts";
import { command } from "./helpers/menu.helper.ts";
import { pick, readPieces } from "./helpers/piece.helper.ts";
import { makePrefab, prefabPicker, readParts, sayText } from "./helpers/prefab.helper.ts";
import { closeSettings, openEditor, openSettings, pickFromMenu, shortcut, tab, toast, waitUntilSaved, withoutFilePickers } from "./helpers/project.helper.ts";
import { beginEmpty } from "./helpers/start.helper.ts";
import { readCamera, readStage, readStageCursor } from "./helpers/stores.helper.ts";
import { dragCanvas } from "./helpers/tool.helper.ts";



/**
 * @description
 * A text with two lines, three codes and a new line in it
 */
const SHOP = "~r~Item ~w~shop~n~~g~$500";

/**
 * @description
 * What a text needs for its letters to be large enough to be clicked one by one, with nothing near it
 */
const LARGE = { position: { x: 100, y: 100 }, letterSize: { x: 1, y: 4 } };

/**
 * @description
 * Give the document a text, and another one further down
 *
 * @param page - The page the editor is on
 * @param text - What the first says
 * @param change - What else it has
 * @returns A promise that settles once they are there, with nothing selected
 */
async function setText(page: Page, text: string, change: Partial<Parameters<typeof setTextDraws>[1][number]> = {}): Promise<void> {
  await setTextDraws(page, [{ name: "Title", text, ...LARGE, ...change }, { name: "Other", text: "Hello", position: { x: 100, y: 300 }, letterSize: { x: 1, y: 4 } }]);
}

/**
 * @description
 * Go into the first text with a double click
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once one types in it
 */
async function goIn(page: Page): Promise<void> {
  const { x, y } = await canvasToWindow(page, { x: 110, y: 115 });

  await page.mouse.dblclick(x, y);
  await expect(canvasText(page)).toBeFocused();
  await expect.poll(async () => readCaret(page)).not.toBeNull();
}

/**
 * @description
 * Go into the first text with the keys, and wait for what shows where the caret is
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once one types in it
 */
async function enter(page: Page): Promise<void> {
  await layer(page, "Title").click();
  await page.getByRole("application", { name: "Canvas" }).focus();
  await press(page, "Enter");
  await expect(canvasText(page)).toBeFocused();
  await expect.poll(async () => readCaret(page)).not.toBeNull();
}

/**
 * @description
 * Read where the caret is in the text of the document
 *
 * @param page - The page the editor is on
 * @returns Where what is selected starts and ends, or null while nothing is typed
 */
async function readCaret(page: Page): Promise<readonly [start: number, end: number] | null> {
  return page.evaluate("(({ typed }) => typed === null ? null : [typed.start, typed.end])(window.__SATD__.typing.getState())");
}

/**
 * @description
 * Read what the document says in the first text
 *
 * @param page - The page the editor is on
 * @returns The text
 */
async function readFirst(page: Page): Promise<string | undefined> {
  return (await readTextDraws(page))[0]?.text;
}

/**
 * @description
 * Press keys one after the other
 *
 * @param page - The page the editor is on
 * @param keys - The keys, as Playwright names them
 * @returns A promise that settles once they are pressed
 */
async function press(page: Page, ...keys: ReadonlyArray<string>): Promise<void> {
  for (const key of keys) {
    await page.keyboard.press(key);
  }
}

test.describe("typing right on the canvas", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
  });

  test("goes into a text with a double click, all of it selected, and has what is typed in its place, as one step", async ({ page }) => {
    await setText(page, SHOP);

    const steps = await readSteps(page);

    await goIn(page);
    expect(await readCaret(page)).toEqual([0, SHOP.length]);
    await expect(canvasText(page)).toHaveValue("~r~Item ~w~shop\n~g~$500");
    await expect(canvasText(page)).toHaveAccessibleName("Text of Title");

    await page.keyboard.type("Sword");
    expect(await readFirst(page)).toBe("Sword");
    await expect(property(page, "Text")).toHaveValue("Sword");
    expect(await readSteps(page)).toBe(steps + 1);

    await press(page, "Escape");
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    await expect(canvasText(page)).toHaveCount(0);
    expect(await readSelection(page)).toEqual(["Title"]);

    await press(page, "ControlOrMeta+z");
    expect(await readFirst(page)).toBe(SHOP);

    await press(page, "Escape");
    expect(await readSelection(page)).toEqual([]);
  });

  test("takes typing back with an undo while one types, and has it again", async ({ page }) => {
    await setText(page, "Item");

    const steps = await readSteps(page);

    await goIn(page);
    await page.keyboard.type("Sword");
    expect(await readSteps(page)).toBe(steps + 1);

    await expect.poll(async () => {
      await press(page, "ControlOrMeta+z");

      return readFirst(page);
    }).toBe("Item");
    expect(await readSteps(page)).toBe(steps);

    await press(page, shortcut("Control+y", "Meta+Shift+z"));
    await expect.poll(async () => readFirst(page)).not.toBe("Item");
    expect(await readSteps(page)).toBe(steps + 1);
  });

  test("makes no step where nothing was typed in the end, and leaves an undo to the document until something is", async ({ page }) => {
    await setText(page, "Item");

    const steps = await readSteps(page);

    await goIn(page);
    await press(page, "PageDown", "s", "Backspace", "Escape");
    expect(await readSteps(page)).toBe(steps);

    await goIn(page);
    await press(page, "ControlOrMeta+z");
    expect(await readSteps(page)).toBe(steps - 1);
  });

  test("keeps what is typed again after an undo of the document took it away", async ({ page }) => {
    await setText(page, "Item");
    await goIn(page);
    await page.keyboard.type("Sword");
    await press(page, "Escape", "Enter", "ControlOrMeta+z");
    await expect(canvasText(page)).toHaveValue("Item");

    await press(page, "ControlOrMeta+a");
    await page.keyboard.type("Sword");
    await press(page, "Escape");
    expect(await readFirst(page)).toBe("Sword");
  });

  test("goes over a code in one step, selects it with Backspace, and takes it out with the next", async ({ page }) => {
    await setText(page, SHOP);
    await goIn(page);
    await press(page, "PageUp", "ArrowRight");
    await expect.poll(async () => readCaret(page)).toEqual([3, 3]);

    await press(page, "ArrowRight", "ArrowRight", "ArrowRight", "ArrowRight", "ArrowRight");
    await expect.poll(async () => readCaret(page)).toEqual([8, 8]);

    await press(page, "ArrowRight");
    expect(await readCaret(page)).toEqual([11, 11]);

    await press(page, "Backspace");
    expect(await readCaret(page)).toEqual([8, 11]);
    expect(await readFirst(page)).toBe(SHOP);

    await press(page, "Backspace");
    expect(await readCaret(page)).toEqual([8, 8]);
    expect(await readFirst(page)).toBe("~r~Item shop~n~~g~$500");

    await press(page, "ControlOrMeta+z");
    expect(await readFirst(page)).toBe(SHOP);
  });

  test("stops at a code while Backspace is held", async ({ page }) => {
    await setText(page, "Item ~w~shop");
    await goIn(page);
    await press(page, "PageDown");

    for (let count = 0; count < 9; count++) {
      await page.keyboard.down("Backspace");
    }

    await page.keyboard.up("Backspace");

    expect(await readFirst(page)).toBe("Item ~w~");
    expect(await readCaret(page)).toEqual([5, 8]);

    await press(page, "Backspace");
    expect(await readFirst(page)).toBe("Item ");
  });

  test("shows the letters and not the error of the game while a code is typed, and the error once one is done with half a code", async ({ page }) => {
    /**
     * @description
     * Read what is drawn of the text in place of it, and how wide that is
     *
     * @returns What is drawn, or null for all of it, and the width
     */
    const read = async (): Promise<readonly [drawn: string | null, text: string]> => page.evaluate("(({ typed }) => [typed.drawn, typed.text])(window.__SATD__.typing.getState())");

    await setText(page, "Item");
    await goIn(page);
    await press(page, "PageDown");
    await page.keyboard.type(" ~");
    expect(await read()).toEqual(["Item ", "Item ~"]);

    await page.keyboard.type("r");
    expect(await read()).toEqual(["Item ", "Item ~r"]);

    await page.keyboard.type("~x");
    expect(await read()).toEqual([null, "Item ~r~x"]);

    await page.keyboard.type(" 50% ~off");
    await press(page, "PageUp");
    await expect.poll(read).toEqual(["Item ~r~x 50% off", "Item ~r~x 50% ~off"]);

    await press(page, "Escape");
    await expect(page.getByRole("tab", { name: "Issues" })).toBeVisible();
    expect(await readFirst(page)).toBe("Item ~r~x 50% ~off");
  });

  test("goes along the lines of the game, where they wrap too, and types a new line with Enter", async ({ page }) => {
    // Two words are too wide for one line.
    await setText(page, "Speed limit", { textSize: { x: 260, y: 0 } });
    await goIn(page);
    await press(page, "PageUp", "ArrowRight", "ArrowRight", "ArrowDown");
    await expect.poll(async () => (await readCaret(page))?.[0]).toBeGreaterThanOrEqual(7);
    await press(page, "ArrowUp");
    expect(await readCaret(page)).toEqual([2, 2]);

    if (shortcut("other", "apple") === "other") {
      await press(page, "End");
      expect(await readCaret(page)).toEqual([5, 5]);
      await press(page, "ArrowDown", "Home");
      expect(await readCaret(page)).toEqual([6, 6]);
      await press(page, "Shift+End");
      expect(await readCaret(page)).toEqual([6, 11]);
      await press(page, "ArrowLeft");
    }
    else {
      await press(page, "ArrowDown", "Meta+ArrowLeft");
      expect(await readCaret(page)).toEqual([6, 6]);
    }

    await press(page, "Enter");
    expect(await readFirst(page)).toBe("Speed ~n~limit");
    await press(page, "Shift+Enter");
    expect(await readFirst(page)).toBe("Speed ~n~~n~limit");
    await press(page, "Backspace", "Backspace");
    expect(await readFirst(page)).toBe("Speed limit");
  });

  test("copies the text as it is written, and has a new line that is pasted be one, however it is written", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await setText(page, SHOP);
    await goIn(page);
    await press(page, "ControlOrMeta+a", "ControlOrMeta+c");
    await expect.poll(async () => page.evaluate("navigator.clipboard.readText()")).toBe(SHOP);

    await press(page, "ControlOrMeta+x");
    await expect.poll(async () => readFirst(page)).toBe("");
    await press(page, "ControlOrMeta+v");
    await expect.poll(async () => readFirst(page)).toBe(SHOP);
    await expect(canvasText(page)).toHaveValue("~r~Item ~w~shop\n~g~$500");

    await press(page, "ControlOrMeta+a");
    await paste(page, "one\ntwo ~y~three");
    await expect.poll(async () => readFirst(page)).toBe("one~n~two ~y~three");
  });

  test("puts the caret where it is clicked, takes a word with two clicks and the whole with three, and selects with a drag and with Shift", async ({ page }) => {
    await setText(page, "one two three");
    await goIn(page);

    const start = await canvasToWindow(page, { x: 101, y: 115 });
    const inside = await canvasToWindow(page, { x: 112, y: 115 });
    const further = await canvasToWindow(page, { x: 200, y: 115 });

    await page.mouse.click(start.x, start.y);
    await expect.poll(async () => readCaret(page)).toEqual([0, 0]);

    await page.waitForTimeout(600);
    await page.mouse.dblclick(inside.x, inside.y);
    await expect.poll(async () => readCaret(page)).toEqual([0, 3]);

    await page.waitForTimeout(600);
    await page.mouse.click(inside.x, inside.y, { clickCount: 3 });
    await expect.poll(async () => readCaret(page)).toEqual([0, 13]);

    await page.waitForTimeout(600);
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(further.x, further.y, { steps: 6 });
    await page.mouse.up();

    const [from, to] = (await readCaret(page))!;

    expect(from).toBe(0);
    expect(to).toBeGreaterThan(3);

    await page.keyboard.down("Shift");
    await page.mouse.click(inside.x, inside.y);
    await page.keyboard.up("Shift");
    expect((await readCaret(page))![0]).toBe(0);
    expect((await readCaret(page))![1]).toBeLessThan(to);

    expect(await readStageCursor(page)).toBe("text");
    await expect(canvasText(page)).toBeFocused();
    expect((await readTextDraws(page))[0]?.position).toEqual({ x: 100, y: 100 });
  });

  test("has the menu of a field for a right click in the text, and that of the canvas beside it", async ({ page }) => {
    await setText(page, "one two three");
    await goIn(page);
    await press(page, "PageUp", "Shift+ArrowRight", "Shift+ArrowRight");
    await page.evaluate(`(() => {
      const field = document.querySelector("[data-slot=canvas-text]");

      window.__menu = null;
      field.addEventListener("contextmenu", event => setTimeout(() => { window.__menu = [event.defaultPrevented, field.selectionStart, field.selectionEnd]; }));
    })()`);

    const inside = await canvasToWindow(page, { x: 130, y: 115 });

    await page.mouse.click(inside.x, inside.y, { button: "right" });
    await expect.poll(async () => page.evaluate("window.__menu")).toEqual([false, 0, 2]);
    await expect(page.getByRole("menu")).toHaveCount(0);

    await press(page, "Escape");

    const beside = await canvasToWindow(page, { x: 400, y: 400 });

    await page.mouse.click(beside.x, beside.y, { button: "right" });
    await expect(page.getByRole("menuitem", { name: "New" })).toBeVisible();
    await expect(canvasText(page)).toHaveCount(0);
  });

  test("goes on while the canvas is zoomed and panned, and brings the caret back into view once one types", async ({ page }) => {
    await setText(page, "one two three");
    await goIn(page);

    const { x, y } = await canvasToWindow(page, { x: 110, y: 115 });
    const before = await readCamera(page);

    await page.mouse.move(x, y);
    await page.keyboard.down("Control");
    await page.mouse.wheel(0, -200);
    await page.keyboard.up("Control");
    await expect.poll(async () => (await readCamera(page)).zoom).toBeGreaterThan(before.zoom);
    await page.mouse.wheel(0, 3000);
    await expect.poll(async () => (await readCamera(page)).y).toBeGreaterThan(before.y + 1000);

    const panned = await readCamera(page);

    await expect(canvasText(page)).toBeFocused();
    await press(page, "PageDown");

    const stage = await readStage(page);

    await expect.poll(async () => (await readCamera(page)).y).toBeLessThan(panned.y);
    expect(await page.evaluate("document.querySelector('[data-slot=canvas]').scrollTop + document.querySelector('[data-slot=canvas]').scrollLeft")).toBe(0);

    const field = (await canvasText(page).boundingBox())!;

    // The field is scrolled to its own caret, beside which an input method opens its window.
    expect(await canvasText(page).evaluate(element => element.scrollLeft)).toBeGreaterThan(50);
    expect(field.y).toBeGreaterThan(stage.y);
    expect(field.y + field.height).toBeLessThan(stage.y + stage.height);

    // Nothing moves while the caret is in view.
    const shown = await readCamera(page);

    await press(page, "ArrowLeft", "x");
    expect(await readCamera(page)).toEqual(shown);
  });

  test("shows no distances while Alt is held, which types an accent on a Mac", async ({ page }) => {
    await setText(page, "one two three");
    await goIn(page);
    await press(page, "PageDown");

    const other = await canvasToWindow(page, { x: 130, y: 315 });

    /**
     * @description
     * Count the pixels of the overlay in the color the distances are drawn in
     *
     * @returns How many there are
     */
    const count = async (): Promise<number> => page.evaluate(`(() => {
      const canvas = document.querySelector("canvas[data-layer=overlay]");
      const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
      let found = 0;

      for (let index = 0; index < data.length; index += 4) {
        found += data[index] === 255 && data[index + 1] === 133 && data[index + 2] === 190 ? 1 : 0;
      }

      return found;
    })()`);

    await page.keyboard.down("Alt");
    await page.mouse.move(other.x, other.y, { steps: 3 });
    await page.waitForTimeout(150);
    expect(await count()).toBe(0);
    await page.keyboard.up("Alt");

    await press(page, "Escape");
    await page.keyboard.down("Alt");
    await page.mouse.move(other.x + 2, other.y, { steps: 3 });
    await expect.poll(count).toBeGreaterThan(0);
    await page.keyboard.up("Alt");
  });

  test("takes what an input method composes, as it does it, and what comes of it", async ({ page }) => {
    await setText(page, "Caf shop");
    await goIn(page);
    await press(page, "PageUp", "ArrowRight", "ArrowRight", "ArrowRight");
    await compose(page, ["´"], "é");
    await expect.poll(async () => readFirst(page)).toBe("Café shop");

    await compose(page, ["n", "ni", "你"], "你");
    await expect.poll(async () => readFirst(page)).toBe("Café你 shop");

    // The game has no such letter. It is one thing to take out, like a code.
    await press(page, "Backspace");
    expect(await readCaret(page)).toEqual([4, 5]);
    await press(page, "Backspace");
    expect(await readFirst(page)).toBe("Café shop");
  });

  test("leaves what is typed as it is as the files of the game arrive, with the caret at the same letter", async ({ page }) => {
    const folder = await writeGameFolder();

    await setText(page, "one two three");
    await goIn(page);
    await page.keyboard.type("four five");
    await press(page, "ArrowLeft");

    const place = async (): Promise<number | undefined> => (await canvasText(page).boundingBox())?.x;
    const before = await place();

    // They come from somewhere else than the settings, which would have the focus.
    await page.evaluate("window.__SATD__.game.setState(({ data }) => ({ data: { ...data, tables: data.tables.map(table => ({ ...table, widths: table.widths.map(width => width * 2) })) } }))");
    await expect.poll(place).toBeGreaterThan(before!);
    await expect(canvasText(page)).toBeFocused();
    expect(await readCaret(page)).toEqual([8, 8]);
    await press(page, "Escape");

    await giveFolder(page, folder);
    await closeSettings(page);
    await goIn(page);
    await page.keyboard.type("six");
    expect(await readFirst(page)).toBe("six");
    await removeFolder(folder);
  });
});

test.describe("what the status bar says while one types on the canvas", () => {
  test("is what there is to do, what the code at the caret does, and what is wrong, in the place of what is selected", async ({ page }) => {
    const words = page.locator("[data-slot=typing-status]");

    await openEditor(page);
    await setText(page, SHOP);
    await enter(page);
    await expect(words).toHaveText("Type the text.Enter for a new line, Esc when you are done.");
    await expect(page.getByTitle("Selection", { exact: true })).toHaveCount(0);

    await press(page, "ArrowLeft", "ArrowRight");
    await expect(words).toContainText("~r~ makes what comes after it red.");
    await expect(words).toContainText("Backspace selects it, and takes it out when pressed again.");
    await press(page, "Backspace");
    await expect(words).toContainText("~r~ makes what comes after it red.");

    await press(page, "ControlOrMeta+a");
    await page.keyboard.type("~y");
    await expect(words).toContainText("~y is a code once another ~ ends it.");
    await page.keyboard.type("~");
    await expect(words).toContainText("~y~ makes what comes after it yellow.");
    await page.keyboard.type("~k~~PED_JUMPING~");
    await expect(words).toContainText("~k~~PED_JUMPING~ shows the key the player has for it.");
    await page.keyboard.type("50% ~off ");
    await expect(words).toContainText("A ~ begins a code and needs another to end it.");

    await press(page, "Escape");
    await expect(words).toHaveCount(0);
    await expect(page.getByTitle("Selection", { exact: true })).toBeVisible();

    // Gone into again, it is no code that is being typed but one that is wrong.
    await press(page, "Enter");
    await expect(words).toContainText("A ~ begins a code and needs another to end it.");
  });

  test("keeps all of what comes first in a small window, and cuts what comes after it", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 700 });
    await openEditor(page);
    await setText(page, "~k~~PED_JUMPING~");
    await enter(page);
    await press(page, "ArrowRight");

    const first = page.getByTitle("~k~~PED_JUMPING~ shows the key the player has for it.");

    await expect(first).toBeVisible();
    expect(await first.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  });
});

test.describe("the ways into a text on the canvas", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
  });

  test("are Enter, the menus and the command menu as well", async ({ page }) => {
    await setText(page, "Item");
    await layer(page, "Title").click();

    /**
     * @description
     * Type what a way in is called, and leave
     *
     * @param name - The name
     * @returns A promise that settles once the canvas has the keys again
     */
    const type = async (name: string): Promise<void> => {
      await expect(canvasText(page)).toBeFocused();
      await page.keyboard.type(name);
      expect(await readFirst(page)).toBe(name);
      await press(page, "Escape");
    };

    await page.getByRole("application", { name: "Canvas" }).focus();
    await press(page, "Enter");
    await type("Enter");

    await pickFromMenu(page, /^Edit text/, "Edit");
    await type("The Edit menu");

    const { x, y } = await canvasToWindow(page, { x: 110, y: 115 });

    await page.mouse.click(x, y, { button: "right" });
    await page.getByRole("menuitem", { name: /^Edit text/ }).click();
    await type("The menu of the canvas");

    await layer(page, "Title").click({ button: "right" });
    await page.getByRole("menuitem", { name: /^Edit text/ }).click();
    await type("The menu of the layers");

    await command(page, "type on the canvas", /^Edit content/);
    await type("The command menu");
  });

  test("type nothing by themselves, however long Enter is held", async ({ page }) => {
    await setText(page, "Item");
    await layer(page, "Title").click();
    await page.getByRole("application", { name: "Canvas" }).focus();

    for (let count = 0; count < 5; count++) {
      await page.keyboard.down("Enter");
    }

    await expect(canvasText(page)).toBeFocused();
    await page.keyboard.up("Enter");
    expect(await readFirst(page)).toBe("Item");

    await press(page, "Enter");
    expect(await readFirst(page)).toBe("~n~");
  });

  test("open no panel, and go through a group first", async ({ page }) => {
    await setText(page, "Item");
    await press(page, "ControlOrMeta+a", "ControlOrMeta+g", "Escape", "ControlOrMeta+b");
    await expect(page.locator("[data-area=properties]")).toHaveCount(0);

    const { x, y } = await canvasToWindow(page, { x: 110, y: 115 });

    await page.mouse.dblclick(x, y);
    expect(await readSelection(page)).toEqual(["Title"]);
    await expect(canvasText(page)).toHaveCount(0);

    await page.waitForTimeout(600);
    await page.mouse.dblclick(x, y);
    await expect(canvasText(page)).toBeFocused();
    await expect(page.locator("[data-area=properties]")).toHaveCount(0);
  });

  test("are for a text that was just drawn too, whose first undo takes it away again", async ({ page }) => {
    await setTextDraws(page, []);
    await press(page, "t");
    await dragCanvas(page, { x: 100, y: 100 }, { x: 300, y: 160 });
    await expect(canvasText(page)).toBeFocused();
    await press(page, "ControlOrMeta+z");
    expect(await readTextDraws(page)).toHaveLength(0);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();

    await press(page, "t");
    await dragCanvas(page, { x: 100, y: 100 }, { x: 300, y: 160 });
    await page.keyboard.type("New words");
    expect(await readFirst(page)).toBe("New words");
  });

  test("lead to the properties where nothing of the text is on the canvas to type into", async ({ page }) => {
    for (const change of [{ letterSize: { x: 0, y: 2 } }, { color: 0xFFFFFF00, outline: 0, shadow: 0 }, { position: { x: -300, y: 100 } }]) {
      await setText(page, "Item", change);
      await layer(page, "Title").click();
      await page.getByRole("application", { name: "Canvas" }).focus();
      await press(page, "Enter");
      await expect(property(page, "Text")).toBeFocused();
      await expect(canvasText(page)).toHaveCount(0);
      await press(page, "Escape");
    }
  });

  test("are there for a locked one with Enter, as it is typed in in the properties", async ({ page }) => {
    await setText(page, "Item");
    await page.evaluate("(() => { const state = window.__SATD__.document.getState(); state.setLocked(['Title'], true); state.select(['Title']); })()");
    await page.getByRole("application", { name: "Canvas" }).focus();
    await press(page, "Enter");
    await expect(canvasText(page)).toBeFocused();
    await page.keyboard.type("Locked");
    expect(await readFirst(page)).toBe("Locked");
  });

  test("lose no key while what shows the text is on its way", async ({ page }) => {
    let arrive: () => void = () => {};
    const held = new Promise<void>(resolve => void (arrive = resolve));

    await page.route("**/assets/typing-painter.helper-*.js", async (route) => {
      await held;
      await route.continue();
    });
    await page.goto("/");
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await setText(page, "Item");
    await layer(page, "Title").click();
    await page.getByRole("application", { name: "Canvas" }).focus();
    await press(page, "Enter", "H", "i", "Enter", "y", "o", "Backspace");
    await expect(canvasText(page)).toHaveValue("Hi\ny");
    expect(await readCaret(page)).toBeNull();

    arrive();
    await expect.poll(async () => readCaret(page)).toEqual([6, 6]);
    expect(await readFirst(page)).toBe("Hi~n~y");
    await page.keyboard.type("es");
    expect(await readFirst(page)).toBe("Hi~n~yes");
  });

  test("keep the keys though the text of the document, which was asked for before, arrives meanwhile", async ({ page }) => {
    let arrive: () => void = () => {};
    const held = new Promise<void>(resolve => void (arrive = resolve));

    await page.route(/\/assets\/(?:sync\.helper|SheetField)-[^/]+\.js$/, async (route) => {
      await held;
      await route.continue();
    });
    await page.goto("/");
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await setText(page, "Item");
    await press(page, "ControlOrMeta+j");
    await expect(page.locator("[data-slot=sheet-place]")).toBeFocused();
    await goIn(page);
    await page.keyboard.type("Sw");

    arrive();
    await expect(page.locator(".cm-content")).toContainText("Sw");
    await expect(canvasText(page)).toBeFocused();
    await page.keyboard.type("ord");
    expect(await readFirst(page)).toBe("Sword");
  });

  test("lead to the properties where that cannot be loaded, with what was typed by then", async ({ page }) => {
    await page.route("**/assets/typing-painter.helper-*.js", async route => route.abort());
    await page.goto("/");
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await setText(page, "Item");
    await layer(page, "Title").click();
    await page.getByRole("application", { name: "Canvas" }).focus();
    await press(page, "Enter");
    await expect(toast(page, "Typing on the canvas could not be loaded.")).toBeVisible();
    await expect(property(page, "Text")).toBeFocused();
    await page.keyboard.type("Sword");
    expect(await readFirst(page)).toBe("Sword");
  });

  test.describe("with a finger", () => {
    test.use({ hasTouch: true });

    test("are two taps, and one more puts the caret", async ({ page }) => {
      await setText(page, "one two three");

      const session = await page.context().newCDPSession(page);
      const place = await canvasToWindow(page, { x: 112, y: 115 });

      const tap = async (): Promise<void> => {
        await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [place] });
        await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      };

      // On a busy machine the second can come too late to belong to the first. It is on a handle of what the first selected.
      await expect(async () => {
        await page.waitForTimeout(600);
        await tap();
        await tap();
        await expect(canvasText(page)).toBeFocused({ timeout: 500 });
      }).toPass();
      await expect.poll(async () => readCaret(page)).toEqual([0, 13]);

      await page.waitForTimeout(600);
      await tap();
      await expect.poll(async () => readCaret(page)).toEqual([1, 1]);
      await expect(canvasText(page)).toBeFocused();
    });
  });
});

test.describe("the words of what is ready-made", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
    await setTextDraws(page, []);
  });

  test("are typed right where they are once a button is drawn, and are what it is set to, with all of it selected as one", async ({ page }) => {
    await pick(page, "rounded button");
    await dragCanvas(page, { x: 200, y: 200 }, { x: 360, y: 260 });
    await expect(canvasText(page)).toBeFocused();
    await expect(canvasText(page)).toHaveAccessibleName("Text of Rounded button");
    await expect.poll(async () => readCaret(page)).toEqual([0, 6]);

    const steps = await readSteps(page);

    await page.keyboard.type("Buy");
    await expect(property(page, "Text")).toHaveValue("Buy");
    expect(await readUnits(page)).toEqual(["[Rounded button]"]);
    expect((await readPieces(page))[0]?.values).toMatchObject({ text: "Buy" });
    expect(await readSteps(page)).toBe(steps + 1);

    // The words are in the middle, so each letter moves the ones before it.
    await press(page, "Home", "Shift+End");
    await expect.poll(async () => readCaret(page)).toEqual([0, 3]);
    await press(page, "End");
    await page.keyboard.type(" it");
    await press(page, "Escape");
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    expect((await readPieces(page))[0]?.values).toMatchObject({ text: "Buy it" });
    expect(await readUnits(page)).toEqual(["[Rounded button]"]);
    await expect(page.getByRole("list", { name: "Changed by hand" })).toHaveCount(0);

    await press(page, "ControlOrMeta+z");
    expect((await readPieces(page))[0]?.values).toMatchObject({ text: "Button" });
    await press(page, "ControlOrMeta+z");
    expect(await readPieces(page)).toEqual([]);
  });

  test("take the button away again with the first undo, where nothing was typed yet", async ({ page }) => {
    await pick(page, "rounded button");
    await press(page, "Enter");
    await expect(canvasText(page)).toBeFocused();
    await press(page, "ControlOrMeta+z");
    expect(await readPieces(page)).toEqual([]);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
  });

  test("are typed in with a double click right on them, and anywhere else one goes into it", async ({ page }) => {
    await pick(page, "window");
    await dragCanvas(page, { x: 200, y: 200 }, { x: 360, y: 300 });
    await expect(canvasText(page)).toBeFocused();
    await press(page, "Escape", "Escape");

    const title = await canvasToWindow(page, { x: 215, y: 210 });
    const body = await canvasToWindow(page, { x: 300, y: 270 });

    await page.mouse.dblclick(title.x, title.y);
    await expect(canvasText(page)).toBeFocused();
    await expect.poll(async () => readCaret(page)).toEqual([0, 6]);
    await page.keyboard.type("Shop");
    await expect(property(page, "Title")).toHaveValue("Shop");
    expect(await readUnits(page)).toEqual(["[Window]"]);

    await page.mouse.dblclick(body.x, body.y);
    await expect(canvasText(page)).toHaveCount(0);
    expect(await readUnits(page)).toHaveLength(1);
    expect(await readUnits(page)).not.toEqual(["[Window]"]);
    expect((await readPieces(page))[0]?.values).toMatchObject({ text: "Shop" });
  });

  test("are left with a press on the rest of it, beside them as well, which takes hold of all of it", async ({ page }) => {
    await pick(page, "window");
    await dragCanvas(page, { x: 200, y: 200 }, { x: 360, y: 300 });
    await expect(canvasText(page)).toBeFocused();
    await page.keyboard.type("Shop");

    // The bar of the window, far from the last letter.
    const bar = await canvasToWindow(page, { x: 330, y: 210 });

    await page.mouse.move(bar.x, bar.y);
    await expect.poll(async () => readStageCursor(page)).toBe("move");
    await dragCanvas(page, { x: 330, y: 210 }, { x: 350, y: 240 });
    await expect(canvasText(page)).toHaveCount(0);
    expect(await readUnits(page)).toEqual(["[Window]"]);

    const [window] = await readPieces(page);

    expect(window?.values).toMatchObject({ text: "Shop" });
    expect(Math.round(window?.place.x ?? 0)).toBe(220);
    expect(Math.round(window?.place.y ?? 0)).toBe(230);
  });

  test("are the number of a ring until the first letter, and that again once it is taken back", async ({ page }) => {
    await pick(page, "radial progress");
    await dragCanvas(page, { x: 200, y: 200 }, { x: 320, y: 320 });
    // It says how full it is, and goes on with that.
    await expect(canvasText(page)).toHaveCount(0);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();

    const [ring] = await readPieces(page);
    const middle = await canvasToWindow(page, { x: (ring?.place.x ?? 0) + (ring?.size.x ?? 0) / 2, y: (ring?.place.y ?? 0) + (ring?.size.y ?? 0) / 2 });
    const steps = await readSteps(page);

    await page.mouse.dblclick(middle.x, middle.y);
    await expect(canvasText(page)).toHaveValue("60%");
    await page.keyboard.type("HP");
    expect((await readPieces(page))[0]?.values).toMatchObject({ "text": "HP", "text-kind": "own" });
    await expect(property(page, "Own text")).toHaveValue("HP");
    expect(await readSteps(page)).toBe(steps + 1);

    // Some browsers take typing back letter by letter.
    await expect(async () => {
      await press(page, "ControlOrMeta+z");
      await expect(canvasText(page)).toHaveValue("60%", { timeout: 200 });
    }).toPass();
    expect((await readPieces(page))[0]?.values["text-kind"]).toBe("percent");
    await expect(property(page, "Own text")).toHaveCount(0);
    expect(await readSteps(page)).toBe(steps);
  });

  test("are reached from the menus and the command menu, while Enter goes into it", async ({ page }) => {
    await pick(page, "rounded button");
    await press(page, "Enter");
    await expect(canvasText(page)).toBeFocused();
    await press(page, "Escape");

    await pickFromMenu(page, /^Edit text$/, "Edit");
    await expect(canvasText(page)).toBeFocused();
    await page.keyboard.type("Menu");
    await press(page, "Escape");
    expect((await readPieces(page))[0]?.values).toMatchObject({ text: "Menu" });

    await command(page, "type on the canvas", /^Edit content/);
    await expect(canvasText(page)).toBeFocused();
    await page.keyboard.type("Command");
    await press(page, "Escape");
    expect((await readPieces(page))[0]?.values).toMatchObject({ text: "Command" });

    await press(page, "Enter");
    await expect(canvasText(page)).toHaveCount(0);
    expect(await readUnits(page)).toHaveLength(7);
  });

  test("follow in the text beside the canvas and in the Pawn code with each letter", async ({ page }) => {
    await pick(page, "rounded button");
    await press(page, "Enter");
    await expect(canvasText(page)).toBeFocused();
    await press(page, "Escape");

    const text = await openText(page);

    await expect(text).toContainText("text: \"Button\"");
    expect(await readText(page)).toContain("piece-settings: \"text\" \"Button\"");
    await page.getByRole("application", { name: "Canvas" }).focus();
    await pickFromMenu(page, /^Edit text$/, "Edit");
    await expect(canvasText(page)).toBeFocused();
    await page.keyboard.type("Buy~n~now");
    await expect(text).toContainText("text: \"Buy~n~now\"");
    expect(await readText(page)).toContain("piece-settings: \"text\" \"Buy~n~now\"");
    await expect(canvasText(page)).toBeFocused();

    await openPawn(page);
    await expect.poll(async () => readPawn(page)).toContain("\"Buy~n~now\"");
    await pickFromMenu(page, /^Edit text$/, "Edit");
    await expect(canvasText(page)).toBeFocused();
    await page.keyboard.type("Sold");
    await expect.poll(async () => readPawn(page)).toContain("\"Sold\"");
    await expect(canvasText(page)).toBeFocused();
  });
});

test.describe("the ways out of a text on the canvas", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
    await setText(page, "Item");
  });

  test("keep what was typed: a press somewhere else, which does there what it does, Enter with Control or Command, and the Tab key", async ({ page }) => {
    await goIn(page);
    await page.keyboard.type("One");

    const other = await canvasToWindow(page, { x: 110, y: 315 });

    await page.mouse.click(other.x, other.y);
    expect(await readFirst(page)).toBe("One");
    expect(await readSelection(page)).toEqual(["Other"]);
    await expect(canvasText(page)).toHaveCount(0);

    await goIn(page);
    await page.keyboard.type("Two");
    await press(page, "ControlOrMeta+Enter");
    expect(await readFirst(page)).toBe("Two");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();

    await press(page, "ControlOrMeta+Enter");
    await expect(page.getByRole("dialog", { name: "Preview" })).toBeVisible();
    await press(page, "Escape");
    await expect(page.getByRole("dialog", { name: "Preview" })).toHaveCount(0);

    await goIn(page);
    await page.keyboard.type("Three");
    await press(page, "Shift+Tab");
    expect(await readFirst(page)).toBe("Three");
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();

    await press(page, "Enter", "Tab");
    await expect(canvasText(page)).toHaveCount(0);
    await expect(page.getByRole("application", { name: "Canvas" })).not.toBeFocused();
    expect(await page.evaluate("document.activeElement === document.body")).toBe(false);
  });

  test("are a press right beside the text as well, where no handle shows meanwhile, and so resizes nothing", async ({ page }) => {
    await layer(page, "Title").click();

    const { x, y } = await canvasToWindow(page, { x: 110, y: 125 });
    let beside = 0;

    // From the letters to the right: the last place the handle at that side is still grabbed from.
    for (let at = x; at < x + 400 && (beside === 0 || beside === at - 2); at += 2) {
      await page.mouse.move(at, y);
      beside = (await readStageCursor(page)).endsWith("-resize") ? at : beside;
    }

    expect(beside).toBeGreaterThan(x);
    await goIn(page);

    const before = (await readTextDraws(page))[0];

    await page.mouse.move(beside, y);
    expect(await readStageCursor(page)).not.toContain("resize");
    await page.mouse.down();
    await page.mouse.move(beside + 40, y, { steps: 4 });
    await page.mouse.up();
    await expect(canvasText(page)).toHaveCount(0);
    expect((await readTextDraws(page))[0]).toEqual(before);
    expect(await readSelection(page)).toEqual([]);
  });

  test("are the command menu and a dialog, after which the canvas has the keys, and another tab, where nothing of it is typed", async ({ page }) => {
    await goIn(page);
    await page.keyboard.type("One");
    await press(page, "ControlOrMeta+k");
    await expect(page.locator("[data-command-menu] input").first()).toBeFocused();
    await expect(canvasText(page)).toHaveCount(0);
    await press(page, "Escape");
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    expect(await readFirst(page)).toBe("One");

    // So has it after a dialog that one went to from there.
    await goIn(page);
    await openSettings(page);
    await expect(canvasText(page)).toHaveCount(0);
    await closeSettings(page);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();

    await goIn(page);
    await page.keyboard.type("Two");
    await page.getByRole("button", { name: "New project" }).first().click();
    await beginEmpty(page);
    await expect(canvasText(page)).toHaveCount(0);
    expect(await readTextDraws(page)).toHaveLength(0);
    await tab(page, "Untitled").first().click();
    await expect.poll(async () => readFirst(page)).toBe("Two");
  });

  test("end it as the TextDraw is gone, and follow what else becomes of the text", async ({ page }) => {
    await goIn(page);
    await sayText(page, "Title", "From ~r~elsewhere~n~here");
    await expect(canvasText(page)).toHaveValue("From ~r~elsewhere\nhere");
    await expect(canvasText(page)).toBeFocused();

    await page.evaluate("window.__SATD__.document.getState().change('Delete', document => ({ ...document, textdraws: document.textdraws.slice(1) }))");
    await expect(canvasText(page)).toHaveCount(0);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
  });
});

test.describe("a text that is typed on the canvas as its project is saved", () => {
  test("is in the file, and is gone on with", async ({ page }) => {
    await withoutFilePickers(page);
    await openEditor(page);
    await setText(page, "Item");
    await goIn(page);
    await page.keyboard.type("Saved");

    const [download] = await Promise.all([page.waitForEvent("download"), press(page, "ControlOrMeta+s")]);

    expect(await readFile(await download.path(), "utf8")).toContain("Saved");
    await expect(canvasText(page)).toBeFocused();
    await page.keyboard.type(" on");
    expect(await readFirst(page)).toBe("Saved on");
  });
});

test.describe("a copy of a prefab that is typed in on the canvas", () => {
  test("has the text as its own, and goes on as another window changes the original", async ({ page, context }) => {
    await openEditor(page);
    await setNest(page, { Card: ["B", "C"] });
    await sayText(page, "B", "hud:arrow");
    await page.evaluate("window.__SATD__.document.getState().change('Text', document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.name === 'B' ? { ...textdraw, font: 1, text: 'Hello', letterSize: { x: 1, y: 4 } } : textdraw) }))");
    await makePrefab(page, "Card");
    await waitUntilSaved(page);

    const other = await context.newPage();

    await other.goto("/");
    await other.getByRole("button", { name: "New project" }).last().click().catch(() => {});
    await beginEmpty(other);
    await tool(other, "Prefab").click();
    await prefabPicker(other).getByRole("button", { name: "More of Card" }).click();
    await other.getByRole("menuitem", { name: "Edit the original" }).click();
    await expect(tab(other, "Card")).toHaveAttribute("aria-selected", "true");

    await page.bringToFront();
    await page.evaluate("window.__SATD__.document.getState().select(['B'])");
    await page.getByRole("application", { name: "Canvas" }).focus();
    await press(page, "Enter");
    await expect.poll(async () => readCaret(page)).toEqual([0, 5]);

    // Nothing of it is the copy's own yet, so it follows.
    await sayText(other, "B", "Good evening");
    await expect(canvasText(page)).toHaveValue("Good evening");
    await expect(canvasText(page)).toBeFocused();

    await press(page, "ControlOrMeta+a");
    await page.keyboard.type("Mine");
    await sayText(other, "B", "Good night");
    await sayText(other, "C", "hud:arrow");
    await expect.poll(async () => readParts(page)).toEqual(["B: Mine", "C: hud:arrow"]);
    await expect(canvasText(page)).toBeFocused();
    await page.keyboard.type(" alone");
    expect(await readParts(page)).toEqual(["B: Mine alone", "C: hud:arrow"]);
  });
});

test.describe("typing on the canvas of a Mac", () => {
  test("has the keys of the system for the ends of a line and of the text", async ({ page }) => {
    await beOnSystem(page, "mac");
    await openEditor(page);
    await setText(page, "one two~n~three four~n~five");
    await enter(page);
    await press(page, "PageUp", "ArrowDown");
    await expect.poll(async () => readCaret(page)).toEqual([10, 10]);

    await press(page, "Meta+ArrowRight");
    expect(await readCaret(page)).toEqual([20, 20]);
    await press(page, "Control+a");
    expect(await readCaret(page)).toEqual([10, 10]);
    await press(page, "Control+e");
    expect(await readCaret(page)).toEqual([20, 20]);
    await press(page, "Control+p");
    expect((await readCaret(page))![0]).toBeLessThanOrEqual(7);
    await press(page, "ArrowDown", "ArrowDown", "ArrowDown", "ArrowDown");
    expect(await readCaret(page)).toEqual([27, 27]);
    await press(page, "Meta+Enter");
    await expect(canvasText(page)).toHaveCount(0);
  });
});

test.describe("the caret on the canvas", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("stands in a centered text that wraps, and a code that is gone beside is written out over it", async ({ page }) => {
    /**
     * @description
     * Count the pixels of the overlay in a color, in a part of the stage
     *
     * @param color - The red, the green and the blue
     * @returns How many there are
     */
    const count = async (color: readonly [number, number, number]): Promise<number> => page.evaluate(`(() => {
      const canvas = document.querySelector("canvas[data-layer=overlay]");
      const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
      const [red, green, blue] = ${JSON.stringify(color)};
      let found = 0;

      for (let index = 0; index < data.length; index += 4) {
        found += data[index] === red && data[index + 1] === green && data[index + 2] === blue ? 1 : 0;
      }

      return found;
    })()`);

    await openEditor(page);
    await setText(page, "Any words ~y~that wrap", { alignment: EAlignment.CENTER, position: { x: 320, y: 100 }, textSize: { x: 0, y: 200 } });
    await enter(page);
    await press(page, "PageUp");
    await expect.poll(async () => readCaret(page)).toEqual([0, 0]);

    const label = [30, 111, 235] as const;
    const fill = await page.evaluate<string>("getComputedStyle(document.documentElement).getPropertyValue('--primary-fill').trim()");
    const color = fill.startsWith("#") ? [1, 3, 5].map(place => Number.parseInt(fill.slice(place, place + 2), 16)) as [number, number, number] : label;
    const bare = await count(color);

    for (let step = 0; step < 10; step++) {
      await press(page, "ArrowRight");
    }

    await expect.poll(async () => readCaret(page)).toEqual([10, 10]);
    await expect.poll(async () => count(color)).toBeGreaterThan(bare + 200);
  });
});

test.describe("a letter on the canvas, among 2,304 TextDraws", () => {
  test("is on the screen before anything around the canvas follows it", async ({ page }) => {
    await openEditor(page);
    await setTextDraws(page, Array.from({ length: 2304 }, (_, index) => ({ name: `td${index}`, text: `T${index}`, scope: index < 2048 ? 0 as const : 1 as const, position: { x: index % 48 * 13, y: Math.floor(index / 48) * 9 }, letterSize: { x: 0.2, y: 0.8 } })));
    await page.evaluate("window.__SATD__.document.getState().select(['td1200'])");
    await page.getByRole("application", { name: "Canvas" }).focus();
    await press(page, "Enter");
    await expect.poll(async () => readCaret(page)).toEqual([0, 5]);
    await expect(page.locator("[data-slot=typing-status]")).toBeVisible();

    // What is another on the page is listed from a letter to the frame it is drawn in. The field itself goes along with the caret, the row of dots
    // is put out of sight with the words it was for, and a field with a number that follows a drag writes what it says already, which is no change.
    await page.evaluate(`(() => {
      const field = document.querySelector("[data-slot=canvas-text]");
      const list = records => records
        .filter(({ attributeName, oldValue, target, type }) => target !== field && (type !== "attributes" || target.dataset.slot !== "canvas-dots") && (type !== "attributes" || target.getAttribute(attributeName) !== oldValue))
        .map(({ target, type }) => type + " of " + (target.outerHTML ?? target.textContent).slice(0, 120));
      const observer = new MutationObserver(records => changed.push(...list(records)));
      let changed = [];

      window.__frames__ = [];
      observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeOldValue: true, characterData: true });
      field.addEventListener("input", () => {
        changed = [];
        requestAnimationFrame(() => window.__frames__.push([...changed, ...list(observer.takeRecords())]));
      }, { capture: true });
    })()`);

    let text = "";

    for (const letter of "Sword") {
      text += letter;
      await page.keyboard.type(letter);
      await expect(property(page, "Text")).toHaveValue(text);
      await expect(layer(page, "td1200")).toContainText(text);
    }

    expect(await page.evaluate("window.__frames__")).toEqual([[], [], [], [], []]);
  });
});
