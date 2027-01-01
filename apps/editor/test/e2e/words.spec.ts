import type { Locator, Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { canvasText, canvasToWindow, layer, property, readSelection, readSteps, readTextDraws, setTextDraws } from "./helpers/document.helper.ts";
import { setNest } from "./helpers/group.helper.ts";
import { command, menuField, menuRow, openMenu } from "./helpers/menu.helper.ts";
import { makePrefab, readParts } from "./helpers/prefab.helper.ts";
import { openEditor, shortcut } from "./helpers/project.helper.ts";
import { readCamera } from "./helpers/stores.helper.ts";



/*
 * The words of a text that are selected, on the canvas and in the field of the properties, and the row of dots that gives them a color.
 */

/**
 * @description
 * What a text needs for its letters to be large enough to be clicked one by one, with nothing near it
 */
const LARGE = { position: { x: 100, y: 150 }, letterSize: { x: 1, y: 4 } };

/**
 * @description
 * What has "You are wanted by the police" wrap before its fifth word, in letters that are large enough to be seen
 */
const WRAPPED = { position: { x: 60, y: 150 }, letterSize: { x: 0.6, y: 2.4 }, textSize: { x: 260, y: 0 } };

/**
 * @description
 * A gold no code can write
 */
const GOLD = 0xF2C14EFF;

/**
 * @description
 * Give the document a text and select it
 *
 * @param page - The page the editor is on
 * @param text - What it says
 * @param change - What else it has
 * @returns A promise that settles once it is there
 */
async function setText(page: Page, text: string, change: Partial<Parameters<typeof setTextDraws>[1][number]> = {}): Promise<void> {
  await setTextDraws(page, [{ name: "Title", text, ...LARGE, ...change }]);
  await layer(page, "Title").click();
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
 * Read where what is selected on the canvas starts and ends in the text of the document
 *
 * @param page - The page the editor is on
 * @returns The two places, or null while nothing is typed
 */
async function readWords(page: Page): Promise<readonly [start: number, end: number] | null> {
  return page.evaluate("(({ typed }) => typed === null ? null : [typed.start, typed.end])(window.__SATD__.typing.getState())");
}

/**
 * @description
 * Find the row of dots over the words on the canvas
 *
 * @param page - The page the editor is on
 * @returns The row
 */
function canvasDots(page: Page): Locator {
  return page.locator("[data-slot=canvas-dots]");
}

/**
 * @description
 * Find a dot
 *
 * @param page - The page the editor is on
 * @param letter - The letter of its code, or "own" for the color of the text
 * @returns The dot
 */
function dot(page: Page, letter: string): Locator {
  return page.locator(`[data-dot="${letter}"]`);
}

/**
 * @description
 * Go into the text on the canvas with the keys, with all of it selected
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once its dots are there
 */
async function enter(page: Page): Promise<void> {
  await page.getByRole("application", { name: "Canvas" }).focus();
  await page.keyboard.press("Enter");
  await expect(canvasText(page)).toBeFocused();
  await expect.poll(async () => readWords(page)).not.toBeNull();
}

/**
 * @description
 * Go into the text on the canvas and select a part of it with the keys
 *
 * @param page - The page the editor is on
 * @param start - How many letters in the part starts
 * @param length - How many letters it has
 * @returns A promise that settles once its dots are there
 */
async function enterAt(page: Page, start: number, length: number): Promise<void> {
  await enter(page);
  await page.keyboard.press("PageUp");

  for (let count = 0; count < start; count++) {
    await page.keyboard.press("ArrowRight");
  }

  for (let count = 0; count < length; count++) {
    await page.keyboard.press("Shift+ArrowRight");
  }

  await expect.poll(async () => readWords(page)).toEqual([start, start + length]);
  await expect(canvasDots(page)).toBeVisible();
}

test.describe("the words that are selected on the canvas", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
  });

  test("have a row of dots right after the double click that goes into the text, and get a color with a click on one", async ({ page }) => {
    await setText(page, "one two three");

    const steps = await readSteps(page);
    const { x, y } = await canvasToWindow(page, { x: 110, y: 165 });

    await page.mouse.dblclick(x, y);
    await expect(canvasDots(page)).toBeVisible();
    await expect(dot(page, "own")).toHaveAttribute("aria-pressed", "true");

    await dot(page, "y").click();
    await expect.poll(async () => readFirst(page)).toBe("~y~one two three");
    await expect(dot(page, "y")).toHaveAttribute("aria-pressed", "true");
    await expect(canvasText(page)).toBeFocused();
    expect(await readWords(page)).toEqual([3, 16]);

    // All of it is one step once one is done.
    await page.keyboard.press("Escape");
    await expect(canvasDots(page)).toHaveCount(0);
    expect(await readSteps(page)).toBe(steps + 1);
    await page.keyboard.press("ControlOrMeta+z");
    expect(await readFirst(page)).toBe("one two three");
  });

  test("get a lighter shade with each click on the same dot, each of which an undo takes back by itself", async ({ page }) => {
    await setText(page, "one two three");
    await enterAt(page, 4, 3);

    for (const text of ["one ~r~two ~w~three", "one ~r~~h~two ~w~three", "one ~r~~h~~h~two ~w~three"]) {
      await dot(page, "r").click();
      await expect.poll(async () => readFirst(page)).toBe(text);
      await expect(dot(page, "r")).toHaveAccessibleName("Red, lighter with each click");
      await expect(canvasText(page)).toBeFocused();
    }

    for (const text of ["one ~r~~h~two ~w~three", "one ~r~two ~w~three", "one two three"]) {
      await page.keyboard.press("ControlOrMeta+z");
      await expect.poll(async () => readFirst(page)).toBe(text);
    }

    // The words are selected again after an undo, and another color can be tried.
    await expect(canvasDots(page)).toBeVisible();
    await dot(page, "g").click();
    await expect.poll(async () => readFirst(page)).toBe("one ~g~two ~w~three");
    await dot(page, "own").click();
    await expect.poll(async () => readFirst(page)).toBe("one two three");

    await page.keyboard.press("ControlOrMeta+z");
    await page.keyboard.press(shortcut("Control+y", "Meta+Shift+z"));
    await expect.poll(async () => readFirst(page)).toBe("one two three");
  });

  test("keep the dot under the pointer as a part of a word goes to another line with its color, and have the row back over them once the pointer leaves it", async ({ page }) => {
    await setText(page, "Buy the pistol for one hundred dollars", { position: { x: 150, y: 120 }, letterSize: { x: 0.5, y: 2.2 }, textSize: { x: 380, y: 0 } });
    await enterAt(page, 23, 3);

    const { x, y } = (await dot(page, "r").boundingBox())!;

    await page.mouse.move(x + 12, y + 12);

    // The game ends a word at a code: what is colored goes up to the line before.
    for (const text of ["Buy the pistol for one ~r~hun~w~dred dollars", "Buy the pistol for one ~r~~h~hun~w~dred dollars"]) {
      await page.mouse.down();
      await page.mouse.up();
      await expect.poll(async () => readFirst(page)).toBe(text);
      await expect(dot(page, "r")).toHaveAttribute("aria-pressed", "true");
      expect(await dot(page, "r").boundingBox()).toMatchObject({ x, y });
    }

    await expect(canvasText(page)).toBeFocused();
    await page.mouse.move(x + 12, y + 120);
    await expect.poll(async () => (await dot(page, "r").boundingBox())!.x).toBeGreaterThan(x + 100);
  });

  test("are never selected together with half a code by an undo, for what is typed then to leave the codes whole", async ({ page }) => {
    await setText(page, "one two three");
    await enterAt(page, 4, 3);

    for (const [letter, text] of [["y", "one ~y~two ~w~three"], ["y", "one ~y~~h~two ~w~three"], ["g", "one ~g~two ~w~three"]] as const) {
      await dot(page, letter).click();
      await expect.poll(async () => readFirst(page)).toBe(text);
    }

    await page.keyboard.press("ControlOrMeta+z");
    await expect.poll(async () => readFirst(page)).toBe("one ~y~~h~two ~w~three");
    expect(await readWords(page)).toEqual([4, 13]);
    await page.keyboard.type("2");
    await expect.poll(async () => readFirst(page)).toBe("one 2 ~w~three");
  });

  test("come to the shades the game has for a word that starts a line, and to no other, and never to a press that does nothing", async ({ page }) => {
    await setText(page, "You are wanted by the police", WRAPPED);
    await enterAt(page, 18, 3);

    for (const text of ["You are wanted by ~p~the ~w~police", "You are wanted by ~p~~h~the ~w~police", "You are wanted by ~p~the ~w~police"]) {
      await dot(page, "p").click();
      await expect.poll(async () => readFirst(page)).toBe(text);
      await expect(dot(page, "p")).toHaveAttribute("aria-pressed", "true");
    }
  });

  test("are told beforehand that a word which starts a line can lose its shade with them", async ({ page }) => {
    await setText(page, "You are wanted by the police", { ...WRAPPED, color: 0xFF252BFF });
    await enterAt(page, 8, 6);

    const note = page.getByText("A word that starts a line can turn another shade: the game has not every one there.");

    await expect(note).toBeVisible();
    await page.keyboard.press("PageDown");
    await page.keyboard.press("Shift+ArrowLeft");
    await expect(canvasDots(page)).toBeVisible();
    await expect(note).toHaveCount(0);
  });

  test("keep the letters they had, whatever those are, and a new line stays one", async ({ page }) => {
    // What a field takes for what is meant by it once it is typed stays as it is here: nobody types it.
    const text = "“Say” no~n~more… 🙂 now";

    await setText(page, text);
    await enter(page);
    await expect.poll(async () => readWords(page)).toEqual([0, text.length]);
    await page.keyboard.press("PageDown");
    await page.keyboard.type("!");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("ControlOrMeta+a");
    await expect(canvasDots(page)).toBeVisible();
    await dot(page, "b").click();
    await expect.poll(async () => readFirst(page)).toBe(text.replace("Say", "~b~Say"));
    await page.keyboard.press("Escape");
    expect(await readFirst(page)).toBe(text.replace("Say", "~b~Say"));
  });

  test("have no row while the pointer selects, one as it is let go of, and none once something is typed", async ({ page }) => {
    await setText(page, "one two three");
    await enterAt(page, 4, 3);

    const from = await canvasToWindow(page, { x: 101, y: 165 });
    const to = await canvasToWindow(page, { x: 200, y: 165 });

    await page.waitForTimeout(600);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 6 });
    await expect.poll(async () => (await readWords(page))![1]).toBeGreaterThan(1);
    await page.waitForTimeout(100);
    await expect(canvasDots(page)).toHaveCount(0);
    await page.mouse.up();
    await expect(canvasDots(page)).toBeVisible();

    await page.keyboard.type("x");
    await expect(canvasDots(page)).toHaveCount(0);

    await page.keyboard.press("Shift+ArrowLeft");
    await expect(canvasDots(page)).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await expect(canvasDots(page)).toHaveCount(0);

    // A blank alone has nothing to color.
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("a b");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Shift+ArrowLeft");
    await expect.poll(async () => readWords(page)).toEqual([1, 2]);
    await page.waitForTimeout(100);
    await expect(canvasDots(page)).toHaveCount(0);
  });

  test("have the row over them, under them where there is no room, never over them, and along with the canvas with nothing rendered", async ({ page }) => {
    await setText(page, "one two three");
    await enterAt(page, 4, 3);

    /**
     * @description
     * Read where the row is, and where the line of the words is
     *
     * @returns Their tops and their bottoms, and where the middle of each is across, in the window
     */
    const read = async (): Promise<{ readonly row: readonly number[]; readonly words: readonly number[] }> => {
      const box = (await canvasDots(page).boundingBox())!;
      const top = await canvasToWindow(page, { x: 100, y: 150 });
      const bottom = await canvasToWindow(page, { x: 100, y: 150 + 4 * 9 });

      return { row: [box.y, box.y + box.height, box.x + box.width / 2], words: [top.y, bottom.y] };
    };

    const first = await read();

    expect(first.row[1]!).toBeLessThan(first.words[0]!);
    expect(first.words[0]! - first.row[1]!).toBeLessThan(20);

    await page.evaluate(`(() => {
      const row = document.querySelector("[data-slot=canvas-dots]");

      window.__rendered__ = [];
      new MutationObserver(records => window.__rendered__.push(...records.filter(({ target, type }) => type !== "attributes" || target !== row).map(({ type }) => type)))
        .observe(row, { subtree: true, childList: true, attributes: true, characterData: true });
    })()`);

    const { x, y } = await canvasToWindow(page, { x: 110, y: 165 });
    const { zoom } = await readCamera(page);

    await page.mouse.move(x, y);
    await page.mouse.wheel(0, -60);
    await expect.poll(async () => (await read()).row[0]! - first.row[0]!).toBeGreaterThan(10);
    await page.keyboard.down("Control");
    await page.mouse.wheel(0, -100);
    await page.keyboard.up("Control");
    await expect.poll(async () => (await readCamera(page)).zoom).toBeGreaterThan(zoom);

    // At the top of the stage it goes under them.
    const stage = (await page.getByRole("application", { name: "Canvas" }).boundingBox())!;

    await page.evaluate(`window.__SATD__.view.getState().panBy({ x: 0, y: ${stage.y + 50 - (await read()).words[0]!} })`);
    await expect(canvasDots(page)).toHaveAttribute("data-side", "bottom");

    const last = await read();

    expect(last.row[0]!).toBeGreaterThan(last.words[1]!);
    expect(await page.evaluate("window.__rendered__")).toEqual([]);

    // A wheel that is turned over the row moves the canvas as well. The dot under the pointer gets a tooltip by that, which marks it.
    const over = (await read()).row;

    await page.mouse.move(over[2]!, (over[0]! + over[1]!) / 2);
    await page.mouse.wheel(0, 20);
    await expect.poll(async () => over[0]! - (await read()).row[0]!).toBeGreaterThan(5);
    await expect(canvasText(page)).toBeFocused();

    // Out of view it is out of sight.
    await page.evaluate("window.__SATD__.view.getState().panBy({ x: 0, y: 4000 })");
    await expect(canvasDots(page)).toHaveAttribute("data-away", "");
  });

  test("never have it past the edge of the stage, nor under the panels of a narrow window", async ({ page }) => {
    await page.setViewportSize({ width: 720, height: 600 });
    await openEditor(page);
    await setText(page, "one two three", { position: { x: 2, y: 150 }, color: GOLD });
    await enter(page);
    await expect(canvasDots(page)).toBeVisible();

    const stage = (await page.getByRole("application", { name: "Canvas" }).boundingBox())!;
    const panel = (await page.locator("[data-slot=panel]").first().boundingBox())!;

    for (const by of [0, -120, 260]) {
      await page.evaluate(`window.__SATD__.view.getState().panBy({ x: ${by}, y: 0 })`);

      const row = (await canvasDots(page).boundingBox())!;

      expect(row.x).toBeGreaterThanOrEqual(stage.x);
      expect(row.x + row.width).toBeLessThanOrEqual(panel.x);
    }
  });

  test("are told what the rest turns to before a dot is pressed, where the game has no way back to the color of the text, and only then", async ({ page }) => {
    await setText(page, "one two three", { color: GOLD });
    await enterAt(page, 4, 3);

    const note = page.getByText("The rest turns yellow: the game has no way back to this text's own color.");

    await expect(note).toBeVisible();
    await expect(page.getByRole("toolbar", { name: "Color of the selected words" })).toHaveAccessibleDescription("The rest turns yellow: the game has no way back to this text's own color.");

    // It stays as it is for as long as the words are selected, and the dots with it: a pointer that rests presses the same one again.
    const { x, y } = (await dot(page, "r").boundingBox())!;

    for (const text of ["one ~r~two ~y~three", "one ~r~~h~two ~y~three", "one ~r~~h~~h~two ~y~three"]) {
      await page.mouse.click(x + 12, y + 12);
      await expect.poll(async () => readFirst(page)).toBe(text);
      await expect(dot(page, "r")).toHaveAccessibleName("Red, lighter with each click");
    }

    expect(await dot(page, "r").boundingBox()).toMatchObject({ x, y });
    await expect(canvasText(page)).toBeFocused();

    await page.keyboard.press("PageDown");
    await page.keyboard.press("Shift+ArrowLeft");
    await expect(dot(page, "own")).toHaveAttribute("aria-disabled", "true");
    await expect(dot(page, "own")).toHaveAccessibleName("The text's own color, which the game has no way back to here");
    await expect(note).toHaveCount(0);
  });

  test("are left as they are in a text that would be too long for the game, which is said", async ({ page }) => {
    const text = `one ${"a".repeat(792)}`;

    await setText(page, text, { letterSize: { x: 0.2, y: 0.8 } });
    await enterAt(page, 0, 1);
    await dot(page, "r").click();
    await expect(page.getByText("That would be 802 characters, and the game takes 799.")).toBeVisible();
    expect(await readFirst(page)).toBe(text);

    await page.keyboard.press("PageDown");
    await page.keyboard.press("Shift+ArrowLeft");
    await dot(page, "r").click();
    await expect.poll(async () => readFirst(page)).toBe(`${text.slice(0, -1)}~r~a`);
  });

  test("have it in a copy of a prefab, whose text is its own from then on", async ({ page }) => {
    await setNest(page, { Card: ["B", "C"] });
    await page.evaluate("window.__SATD__.document.getState().change('Text', document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.name === 'B' ? { ...textdraw, font: 1, text: 'Hello you', letterSize: { x: 1, y: 4 } } : textdraw) }))");
    await makePrefab(page, "Card");
    await page.evaluate("window.__SATD__.document.getState().select(['B'])");
    await enterAt(page, 6, 3);
    await dot(page, "p").click();
    await expect.poll(async () => (await readParts(page))[0]).toBe("B: Hello ~p~you");
  });
});

test.describe("the words that are selected in the field of a text", () => {
  /**
   * @description
   * Select a part of what the field holds with the keys
   *
   * @param page - The page the editor is on
   * @param start - How many letters in the part starts
   * @param length - How many letters it has
   * @returns A promise that settles once its dots are there
   */
  async function mark(page: Page, start: number, length: number): Promise<void> {
    const field = property(page, "Text");

    await field.click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("ArrowLeft");

    for (let count = 0; count < start; count++) {
      await page.keyboard.press("ArrowRight");
    }

    for (let count = 0; count < length; count++) {
      await page.keyboard.press("Shift+ArrowRight");
    }

    await expect(page.getByRole("toolbar", { name: "Color of the selected words" })).toBeVisible();
  }

  /**
   * @description
   * Read what is selected in the field
   *
   * @param page - The page the editor is on
   * @returns The words
   */
  async function readMarked(page: Page): Promise<string> {
    return property(page, "Text").evaluate<string, { readonly selectionEnd: number; readonly selectionStart: number; readonly value: string }>(field => field.value.slice(field.selectionStart, field.selectionEnd));
  }

  test.beforeEach(async ({ page }) => {
    await openEditor(page);
  });

  test("have the dots in place of what Enter does, with nothing moved, and get a color with a click", async ({ page }) => {
    await setText(page, "one two three", { color: GOLD });

    const row = page.getByRole("toolbar", { name: "Color of the selected words" });
    const next = page.getByRole("combobox", { name: "Font" });
    const before = await next.boundingBox();
    const steps = await readSteps(page);

    await expect(row).toHaveCount(0);
    await mark(page, 4, 3);
    await expect(page.getByText("Enter types ~n~, a new line")).toHaveCount(0);
    await expect(page.getByText("The rest turns yellow: the game has no way back to this text's own color.")).toBeVisible();
    expect(await next.boundingBox()).toEqual(before);

    await dot(page, "r").click();
    await expect(property(page, "Text")).toHaveValue("one ~r~two ~y~three");
    await expect(property(page, "Text")).toBeFocused();
    expect(await readMarked(page)).toBe("two");
    await dot(page, "r").click();
    await expect(property(page, "Text")).toHaveValue("one ~r~~h~two ~y~three");
    expect(await readMarked(page)).toBe("two");
    expect(await readSteps(page)).toBe(steps + 1);

    await page.keyboard.press("ControlOrMeta+z");
    await expect(property(page, "Text")).toHaveValue("one ~r~two ~y~three");
    await page.keyboard.press("ControlOrMeta+z");
    await expect(property(page, "Text")).toHaveValue("one two three");
    expect(await readFirst(page)).toBe("one two three");
    await expect(row).toBeVisible();

    // What is typed takes the place of the words, and the dots go with them.
    await page.keyboard.type("x");
    await expect(row).toHaveCount(0);
    expect(await next.boundingBox()).toEqual(before);

    await page.keyboard.press("ControlOrMeta+a");
    await expect(row).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(row).toHaveCount(0);
  });

  test("have the dots once the pointer that selects is let go of, and for as long as the field has the focus", async ({ page }) => {
    await setText(page, "one two three");

    const row = page.getByRole("toolbar", { name: "Color of the selected words" });
    const { x, y } = (await property(page, "Text").boundingBox())!;

    await page.mouse.move(x + 9, y + 12);
    await page.mouse.down();
    await page.mouse.move(x + 60, y + 12, { steps: 5 });
    await page.waitForTimeout(100);
    await expect(row).toHaveCount(0);
    await page.mouse.up();
    await expect(row).toBeVisible();

    await layer(page, "Title").click();
    await expect(row).toHaveCount(0);
  });

  test("are those of several texts that say the same in the same color", async ({ page }) => {
    await setTextDraws(page, [{ name: "A", text: "one two", ...LARGE }, { name: "B", text: "one two", position: { x: 100, y: 250 } }, { name: "C", text: "one two", color: GOLD }]);
    await layer(page, "A").click();
    await layer(page, "B").click({ modifiers: ["ControlOrMeta"] });
    await mark(page, 0, 3);
    await dot(page, "g").click();
    await expect.poll(async () => (await readTextDraws(page)).map(({ text }) => text)).toEqual(["~g~one ~w~two", "~g~one ~w~two", "one two"]);

    await page.keyboard.press("ControlOrMeta+z");
    await layer(page, "C").click({ modifiers: ["ControlOrMeta"] });
    await expect.poll(async () => readSelection(page)).toEqual(["A", "B", "C"]);
    await property(page, "Text").click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.waitForTimeout(100);
    await expect(page.getByRole("toolbar", { name: "Color of the selected words" })).toHaveCount(0);
  });
});

test.describe("the command that colors the selected words", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
    await setText(page, "one two three");
  });

  test("takes the keys to the dots on the canvas, where the arrows, Enter and the space bar are for them, and Escape goes back to the text", async ({ page }) => {
    await enterAt(page, 0, 3);
    await command(page, "~y~", /^Color the selected words/);
    await expect(dot(page, "own")).toBeFocused();
    expect(await readWords(page)).toEqual([0, 3]);

    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await expect(dot(page, "p")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect.poll(async () => readFirst(page)).toBe("~p~one ~w~two three");
    await expect(dot(page, "p")).toBeFocused();
    await page.keyboard.press("Space");
    await expect.poll(async () => readFirst(page)).toBe("~p~~h~one ~w~two three");
    await expect(page.locator("[data-slot=announcer]")).toContainText("The words are a lighter purple.");

    // A letter is no tool here, Backspace deletes nothing, and what is copied, pasted and cut is no TextDraw.
    for (const key of ["b", "Backspace", "ControlOrMeta+c", "ControlOrMeta+v", "ControlOrMeta+x"]) {
      await page.keyboard.press(key);
    }

    await expect(dot(page, "p")).toBeFocused();
    expect(await readTextDraws(page)).toHaveLength(1);
    await page.keyboard.press("ControlOrMeta+z");
    await expect.poll(async () => readFirst(page)).toBe("~p~one ~w~two three");
    await expect(dot(page, "p")).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(canvasText(page)).toBeFocused();
    expect(await readWords(page)).toEqual([3, 6]);
    await page.keyboard.type("1");
    await expect.poll(async () => readFirst(page)).toBe("~p~1 ~w~two three");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
  });

  test("ends the typing as the Tab key goes on from the dots, or something else is pressed", async ({ page }) => {
    await enter(page);
    await expect(canvasDots(page)).toBeVisible();
    await command(page, "color the selected", /^Color the selected words/);
    await expect(dot(page, "own")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(canvasText(page)).toHaveCount(0);
    await expect(canvasDots(page)).toHaveCount(0);
    expect(await page.evaluate("document.activeElement === document.body")).toBe(false);
  });

  test("leads to the dots of the field as well, which the Tab key goes to by itself", async ({ page }) => {
    await property(page, "Text").click();
    await page.keyboard.press("ControlOrMeta+a");
    await command(page, "highlight", /^Color the selected words/);
    await expect(dot(page, "own")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(property(page, "Text")).toHaveValue("~r~one two three");
    await expect(dot(page, "r")).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(property(page, "Text")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(dot(page, "r")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(property(page, "Text")).toBeFocused();
  });

  test("leaves the keys on the dot of the field as what it did is taken back, where the next Enter is for it and not typed over the words", async ({ page }) => {
    await property(page, "Text").click();
    await page.keyboard.press("ControlOrMeta+a");
    await expect(dot(page, "own")).toBeVisible();
    await page.keyboard.press("Tab");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(property(page, "Text")).toHaveValue("~r~one two three");
    await page.keyboard.press("ControlOrMeta+z");
    await expect(property(page, "Text")).toHaveValue("one two three");
    await page.waitForTimeout(100);
    await expect(dot(page, "r")).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(property(page, "Text")).toHaveValue("~r~one two three");
    await expect(dot(page, "r")).toBeFocused();
  });

  test("says that no words are selected while none are, and after the menu was closed, and knows of those that were selected since", async ({ page }) => {
    await openMenu(page);
    await menuField(page).fill("color the selected words");
    await expect(menuRow(page, /^Color the selected words/)).toContainText("No words of a text are selected");
    await page.keyboard.press("Escape");

    await enter(page);
    await expect(canvasDots(page)).toBeVisible();
    await command(page, "color the selected words", /^Color the selected words/);
    await expect(dot(page, "own")).toBeFocused();
    await openMenu(page);
    await page.keyboard.press("Escape");
    await openMenu(page);
    await menuField(page).fill("color the selected words");
    await expect(menuRow(page, /^Color the selected words/)).toContainText("No words of a text are selected");
  });
});

test.describe("the dots under a finger", () => {
  test.use({ hasTouch: true });

  test("leave the keys with the text, and with them the keyboard of a tablet", async ({ page }) => {
    await openEditor(page);
    await setText(page, "one two three");
    await enter(page);
    await expect(canvasDots(page)).toBeVisible();
    await page.evaluate("window.__left__ = 0; document.querySelector('[data-slot=canvas-text]').addEventListener('blur', () => { window.__left__++; })");

    await dot(page, "b").tap();
    await expect.poll(async () => readFirst(page)).toBe("~b~one two three");
    await dot(page, "b").tap();
    await expect.poll(async () => readFirst(page)).toBe("~b~~h~one two three");
    await expect(canvasText(page)).toBeFocused();
    expect(await page.evaluate("window.__left__")).toBe(0);
  });
});
