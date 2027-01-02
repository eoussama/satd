import type { Locator, Page } from "@playwright/test";
import type { ITextDraw } from "@satd/model";
import type { TPawnExportInit } from "@satd/pawn";

import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";
import { EScope } from "@satd/model";
import { EPawnTarget, exportPawn } from "@satd/pawn";

import { codeField, openPawn, openText, readPawn, SCRIPT_FIELD, TEXT_FIELD } from "./helpers/code.helper.ts";
import { layer, property, putInMiddle, readSelection, readTextDraws, scrubHandle, setTextDraws } from "./helpers/document.helper.ts";
import { openEditor, renameDocument, toast, waitUntilSaved } from "./helpers/project.helper.ts";
import { beginProject } from "./helpers/start.helper.ts";
import { clickCanvas, dragCanvas, readTextDraw } from "./helpers/tool.helper.ts";



/**
 * @description
 * A screen of 60 TextDraws, in rows of six, one of which has a name no variable can have
 */
const SCREEN: ReadonlyArray<Partial<ITextDraw> & { readonly name: string }> = Array.from({ length: 60 }, (_, index) => ({
  name: index === 7 ? "my td" : `gTd${index}`,
  text: `Text ${index}`,
  outline: 1,
  scope: index >= 50 ? EScope.PLAYER : EScope.GLOBAL,
  position: { x: 10 + index % 6 * 100, y: 10 + Math.floor(index / 6) * 40 },
}));

/**
 * @description
 * Find a line of the code
 *
 * @param page - The page the editor is on
 * @param text - Something it holds
 * @returns The line
 */
function line(page: Page, text: string): Locator {
  return codeField(page, SCRIPT_FIELD).locator(".cm-line", { hasText: text });
}

/**
 * @description
 * Find the lines that are marked as those of what is selected
 *
 * @param page - The page the editor is on
 * @returns The lines
 */
function marked(page: Page): Locator {
  return codeField(page, SCRIPT_FIELD).locator(".cm-picked");
}

/**
 * @description
 * Write the document as it is now, the way the dialog does it
 *
 * @param page - The page the editor is on
 * @param options - What differs from how a project is written by default
 * @returns A promise that settles with the code
 */
async function write(page: Page, options: TPawnExportInit = {}): Promise<string> {
  return exportPawn(await readTextDraws(page), options).code;
}

/**
 * @description
 * Wait for the code that shows to be the document as it is now
 *
 * @param page - The page the editor is on
 * @param options - What differs from how a project is written by default
 * @returns A promise that settles once it is
 */
async function expectCurrent(page: Page, options: TPawnExportInit = {}): Promise<void> {
  // The code of thousands takes a busy machine longer than a look usually waits.
  await expect.poll(async () => await readPawn(page) === await write(page, options), { timeout: 20_000 }).toBe(true);
}

/**
 * @description
 * Select a TextDraw with a click on the canvas, where its text starts
 *
 * @param page - The page the editor is on
 * @param name - The name of the TextDraw
 * @returns A promise that settles once it is selected
 */
async function pick(page: Page, name: string): Promise<void> {
  const { position } = await readTextDraw(page, name);

  await clickCanvas(page, { x: position.x + 4, y: position.y + 6 });
  await expect.poll(() => readSelection(page)).toEqual([name]);
}

/**
 * @description
 * Read how far the code is scrolled
 *
 * @param page - The page the editor is on
 * @returns The distance from its top, in CSS pixels
 */
async function readScroll(page: Page): Promise<number> {
  return page.locator("[data-slot=script-field] .cm-scroller").evaluate(({ scrollTop }) => scrollTop);
}

test.describe("the Pawn code beside the canvas", () => {
  test.beforeEach(async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openEditor(page);
    await setTextDraws(page, SCREEN);
  });

  test("is a tab of the panel of the text, with a shortcut and an item of the View menu of its own, and is remembered", async ({ page }) => {
    const panel = page.getByRole("complementary", { name: "Text" });

    await openPawn(page);
    expect(await readPawn(page)).toBe(await write(page));
    await expect(page.getByRole("tab", { name: "Pawn" })).toHaveAttribute("aria-selected", "true");
    await expect(panel.getByRole("button", { name: "Copy as Pawn" })).toBeVisible();

    await waitUntilSaved(page);
    await page.reload();
    await expect(codeField(page, SCRIPT_FIELD)).toContainText("new Text:gTd0;");

    // Its shortcut closes the panel, and the button of the code opens it on the tab it was left on.
    await page.keyboard.press("ControlOrMeta+.");
    await expect(panel).toBeHidden();
    expect(await readPawn(page)).toBe("");
    await page.getByRole("button", { name: "Code", exact: true }).click();
    await expect(codeField(page, SCRIPT_FIELD)).toBeVisible();

    // The shortcut of the text shows the text, whatever the panel shows, with its end in view, where the caret is.
    await page.keyboard.press("ControlOrMeta+j");
    await expect(codeField(page, TEXT_FIELD)).toContainText("gTd59 {");
    await expect(panel.getByRole("button", { name: "Copy as text" })).toBeVisible();
    expect(await readPawn(page)).toBe("");

    await page.getByRole("button", { name: "View", exact: true }).click();
    await page.getByRole("menuitemcheckbox", { name: /^Pawn code/ }).click();
    await expect(page.getByRole("menuitemcheckbox", { name: /^Pawn code/ })).toBeChecked();
    await expect(page.getByRole("menuitemcheckbox", { name: /^Text/ })).not.toBeChecked();
    await page.keyboard.press("Escape");
    await expect(codeField(page, SCRIPT_FIELD)).toBeVisible();
  });

  test("loads what it is made of once it shows first, and nothing of what the text is made of", async ({ page }) => {
    const loaded: Array<string> = [];

    // Nothing is loaded ahead, as it is in a moment with nothing else to do: what is asked for here is what the panel asks for.
    await waitUntilSaved(page);
    await page.addInitScript("window.requestIdleCallback = () => 0;");
    await page.reload();
    await expect(page.getByRole("status")).toHaveText(/TextDraws/);

    page.on("request", request => loaded.push(new URL(request.url()).pathname));
    await openPawn(page);
    expect(loaded.filter(path => path.includes("ScriptField"))).toHaveLength(1);

    await page.keyboard.press("ControlOrMeta+.");
    await openPawn(page);
    await expect(codeField(page, SCRIPT_FIELD)).toContainText("new Text:gTd0;");
    expect(loaded.filter(path => path.includes("ScriptField"))).toHaveLength(1);
    expect(loaded.filter(path => /SheetField|sync/.test(path))).toEqual([]);
  });

  test("follows a drag and a scrub while they go on, an undo, a new TextDraw and another project", async ({ page }) => {
    await openPawn(page);
    await dragCanvas(page, { x: 14, y: 16 }, { x: 64, y: 76 }, { holds: true });

    expect((await readTextDraw(page, "gTd0")).position.x).toBeGreaterThan(30);
    await expect(line(page, "gTd0 = ")).toHaveClass(/cm-lit/);
    await expectCurrent(page);
    await expect(line(page, "gTd0 = ")).toHaveText((await write(page)).split("\n").find(row => row.startsWith("gTd0 = "))!);
    await page.mouse.up();
    await page.keyboard.press("ControlOrMeta+z");
    await expect(line(page, "gTd0 = ")).toHaveText("gTd0 = TextDrawCreate(10.0, 10.0, \"Text 0\");");
    await expect(line(page, "gTd0 = ")).not.toHaveClass(/cm-lit/);

    const box = (await (await scrubHandle(page, "Position X")).boundingBox())!;

    await page.mouse.move(box.x + 4, box.y + 8);
    await page.mouse.down();
    await page.mouse.move(box.x + 44, box.y + 8, { steps: 4 });

    const { x } = (await readTextDraw(page, "gTd0")).position;

    expect(x).toBeGreaterThan(10);
    await expect(line(page, "gTd0 = ")).toHaveText(`gTd0 = TextDrawCreate(${x}.0, 10.0, "Text 0");`);
    await page.mouse.up();

    await page.keyboard.press("Escape");
    await page.keyboard.press("t");
    await putInMiddle(page);
    await expectCurrent(page);
    await expect(marked(page).first()).toBeInViewport();

    await beginProject(page);
    await expect(codeField(page, SCRIPT_FIELD)).toContainText("There is no code yet");
    await page.keyboard.press("t");
    await putInMiddle(page);
    await expectCurrent(page);
  });

  test("has what was typed in the text, half typed or not, once it is looked at", async ({ page }) => {
    await setTextDraws(page, SCREEN.slice(0, 2));

    const text = await openText(page);

    await text.locator(".cm-line", { hasText: "text: \"Text 0\"" }).click();
    await page.keyboard.press("End");
    await page.keyboard.type("\nshadow: 3;");
    await page.keyboard.press("ControlOrMeta+.");
    await expect(line(page, "Shadow(gTd0")).toHaveText("TextDrawSetShadow(gTd0, 3);");
    await expect(page.getByRole("tab", { name: "Pawn" })).toBeFocused();
    await expectCurrent(page);

    // The text is as it was left, and has what was done meanwhile.
    await layer(page, "gTd1").click();
    await property(page, "Outline size").fill("4");
    await property(page, "Outline size").press("Enter");
    await page.getByRole("tab", { name: "Text" }).click();
    await expect(text.locator(".cm-line", { hasText: "outline: 4;" })).toBeVisible();
    await expect(text).toContainText("shadow: 3;");
  });

  test("changes only the lines that differ, and leaves the scroll, what is selected in it and the lines under a changing number where they are", async ({ page }) => {
    await openPawn(page);
    await pick(page, "gTd30");
    await expect(line(page, "gTd30 = ")).toBeInViewport();
    await line(page, "Outline(gTd31").getByText("TextDrawSetOutline").dblclick();
    await pick(page, "gTd30");

    const other = await line(page, "gTd31 = ").elementHandle();
    const { y } = (await line(page, "gTd31 = ").boundingBox())!;
    const scroll = await readScroll(page);
    const box = (await (await scrubHandle(page, "Position X")).boundingBox())!;

    await page.mouse.move(box.x + 4, box.y + 8);
    await page.mouse.down();

    for (let step = 1; step < 12; step++) {
      await page.mouse.move(box.x + 4 + step * 7, box.y + 8);
      await expectCurrent(page);
      expect((await line(page, "gTd31 = ").boundingBox())!.y).toBe(y);
    }

    await page.mouse.up();
    expect(await readScroll(page)).toBe(scroll);
    expect(await line(page, "gTd31 = ").evaluate((element, known) => element === known, other)).toBe(true);

    await codeField(page, SCRIPT_FIELD).focus();
    await page.keyboard.press("ControlOrMeta+c");
    await expect.poll(async () => page.evaluate<string>("navigator.clipboard.readText()")).toBe("TextDrawSetOutline");
  });

  test("marks the lines of what is selected and shows them, and selects the TextDraw whose lines are clicked", async ({ page }) => {
    await openPawn(page);
    await clickCanvas(page, { x: 114, y: 336 });
    await expect(marked(page)).toHaveText([/^gTd49 = TextDrawCreate/, "TextDrawSetOutline(gTd49, 1);"]);
    await expect(line(page, "gTd49 = ")).toBeInViewport();
    await expect(codeField(page, SCRIPT_FIELD)).not.toBeFocused();

    const scroll = await readScroll(page);

    await line(page, "gTd48 = ").click();
    expect(await readSelection(page)).toEqual(["gTd48"]);
    await expect(layer(page, "gTd48")).toHaveAttribute("aria-selected", "true");
    await line(page, "gTd49 = ").click({ modifiers: ["ControlOrMeta"] });
    expect(await readSelection(page)).toEqual(["gTd48", "gTd49"]);
    await line(page, "gTd46 = ").click({ modifiers: ["Shift"] });
    expect((await readSelection(page)).sort()).toEqual(["gTd46", "gTd47", "gTd48", "gTd49"]);
    expect(await readScroll(page)).toBe(scroll);

    // The keyboard goes along the lines too.
    await line(page, "gTd48 = ").click();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    expect(await readSelection(page)).toEqual(["gTd47"]);
  });

  test("is not typed in, and says where it can be changed", async ({ page }) => {
    await openPawn(page);
    await pick(page, "gTd0");
    await line(page, "gTd0 = ").click();

    const before = await readTextDraws(page);
    const said = page.locator(".cm-refusal");

    await page.keyboard.type("b");
    await expect(said).toHaveText("This code follows the document. Change that on the canvas or as text, or import code.");
    await page.keyboard.press("Delete");
    await page.keyboard.press("ControlOrMeta+v");
    await expect(said).toBeVisible();
    expect(await readTextDraws(page)).toEqual(before);
    expect(await readPawn(page)).toBe(await write(page));

    await page.keyboard.press("ArrowDown");
    await expect(said).toHaveCount(0);

    // Nothing was typed in it to undo, so an undo is the one of the document.
    await property(page, "Outline size").fill("3");
    await property(page, "Outline size").press("Enter");
    await line(page, "gTd0 = ").click();
    await page.keyboard.press("ControlOrMeta+z");
    await expect(line(page, "Outline(gTd0")).toHaveText("TextDrawSetOutline(gTd0, 1);");
  });

  test("changes its server in the panel and its other options beside it, says the same as the dialog, and leaves as it is", async ({ page }) => {
    await openPawn(page);
    await page.getByRole("complementary", { name: "Text" }).getByRole("button", { name: "SA-MP" }).click();
    await expectCurrent(page, { target: EPawnTarget.SAMP });

    await page.getByRole("button", { name: "Options of the code" }).click();
    await page.getByRole("switch", { name: "Functions" }).click();
    await page.getByRole("textbox", { name: "Function name" }).fill("Hud");

    const options = { target: EPawnTarget.SAMP, functions: true, functionName: "Hud" };

    await expectCurrent(page, options);

    // All of the panel is beside the options, and none under them.
    const [panel, popover] = await Promise.all([page.getByRole("complementary", { name: "Text" }).boundingBox(), page.getByRole("dialog", { name: "Options of the code" }).boundingBox()]);

    expect(popover!.x + popover!.width).toBeLessThanOrEqual(panel!.x);
    await page.keyboard.press("Escape");

    const code = await write(page, options);

    await page.getByRole("button", { name: "Copy as Pawn" }).click();
    await expect(toast(page, "Copied the code of 60 TextDraws for SA-MP")).toBeVisible();
    expect(await page.evaluate<string>("navigator.clipboard.readText()")).toBe(code);

    await renameDocument(page, "Bank");

    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download as Pawn" }).click()]);

    expect(download.suggestedFilename()).toBe("Bank.pwn");
    expect(await readFile(await download.path(), "utf8")).toBe(code);

    await page.keyboard.press("ControlOrMeta+e");
    await page.evaluate("navigator.clipboard.writeText('')");
    await page.getByRole("dialog", { name: "Export to Pawn" }).getByRole("button", { name: "Copy", exact: true }).click();
    await expect.poll(async () => page.evaluate<string>("navigator.clipboard.readText()")).toBe(code);
  });

  test("goes on in the next row to the right of where a line starts, and leaves no row blank, in functions too", async ({ page }) => {
    await openPawn(page);
    await page.getByRole("button", { name: "Options of the code" }).click();
    await page.getByRole("switch", { name: "Functions" }).click();
    await page.getByRole("button", { name: "Arrays" }).click();
    await page.keyboard.press("Escape");
    await pick(page, "gTd20");
    await expect(marked(page).first()).toBeInViewport();

    // Each row of a line as its left edge, from the letters that stand in it. The 4 asks the browser for the texts of the line alone.
    const rows = await marked(page).evaluateAll(lines => lines.map((line) => {
      const { top } = line.getBoundingClientRect();
      const text = line.ownerDocument.createTreeWalker(line, 4);
      const lefts = new Map<number, number>();

      for (let node = text.nextNode(); node !== null; node = text.nextNode()) {
        for (let index = 0; index < node.textContent!.length; index++) {
          const range = line.ownerDocument.createRange();

          range.setStart(node, index);
          range.setEnd(node, index + 1);

          const box = range.getBoundingClientRect();
          const row = Math.floor((box.top - top) / 18);

          if (node.textContent![index]!.trim() !== "" && box.width > 0) {
            lefts.set(row, Math.min(lefts.get(row) ?? Infinity, box.left));
          }
        }
      }

      return Array.from({ length: Math.round(line.getBoundingClientRect().height / 18) }, (_, row) => lefts.get(row) ?? null);
    }));

    expect(rows.some(row => row.length > 1)).toBe(true);

    for (const [first, ...others] of rows) {
      expect(first).not.toBeNull();
      others.forEach(left => expect(left).toBeGreaterThan(first! + 20));
    }
  });

  test("is of what is selected alone when that is asked for, in the dialog too", async ({ page }) => {
    const only = page.getByRole("button", { name: "Selected only" });

    await openPawn(page);
    await expect(only).toBeDisabled();
    await pick(page, "gTd3");
    await only.click();

    const [, , , third, fourth] = await readTextDraws(page);

    await expect.poll(() => readPawn(page)).toBe(exportPawn([third!]).code);

    // Another TextDraw that is selected takes its place, and a click in the code leaves it there.
    await pick(page, "gTd4");
    await expect.poll(() => readPawn(page)).toBe(exportPawn([fourth!]).code);
    await line(page, "gTd4 = ").click();
    expect(await readSelection(page)).toEqual(["gTd4"]);

    await page.keyboard.press("ControlOrMeta+e");
    await expect(page.getByRole("dialog", { name: "Export to Pawn" }).getByRole("button", { name: "Selected 1" })).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Escape");
    await only.click();
    await expectCurrent(page);
  });

  test("is asked for what is selected alone from the button over it, whose tip lets the click through", async ({ page }) => {
    await openPawn(page);
    await pick(page, "gTd3");

    const [over, under] = await Promise.all(["Download as Pawn", "Selected only"].map(async name => (await page.getByRole("button", { name }).boundingBox())!));

    await page.mouse.move(over!.x + 8, over!.y + 8);
    await expect(page.locator("[data-slot=tooltip-content]", { hasText: "Download as Pawn" })).toBeVisible();
    await page.mouse.move(under!.x + under!.width - 8, under!.y + 12, { steps: 8 });
    await page.mouse.down();
    await page.mouse.up();
    await expect(page.getByRole("button", { name: "Selected only" })).toHaveAttribute("aria-pressed", "true");
  });

  test("lists what could not be written, and goes to it", async ({ page }) => {
    await openPawn(page);

    const list = page.getByRole("list", { name: "Could not be written as it is" });

    await list.getByRole("button", { name: /my td/ }).click();
    expect(await readSelection(page)).toEqual(["my td"]);
    await expect(line(page, "my_td = ")).toBeInViewport();
    await expect(line(page, "my_td = ")).toHaveClass(/cm-picked/);

    await property(page, "Name").fill("yours");
    await property(page, "Name").press("Enter");
    await expect(list).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Everything is written as it is" })).toBeDisabled();
  });

  test("keeps more room for the code than for what could not be written, in a window that is zoomed to twice its size too", async ({ page }) => {
    await setTextDraws(page, Array.from({ length: 6 }, (_, index) => ({ name: `my td ${index}` })));
    await page.setViewportSize({ width: 720, height: 450 });
    await openPawn(page);

    const list = page.getByRole("list", { name: "Could not be written as it is" });
    const [code, notes] = await Promise.all([page.locator("[data-slot=script-field]").boundingBox(), list.boundingBox()]);

    expect(code!.height).toBeGreaterThan(notes!.height);

    // The last of the notes is still scrolled to.
    await list.hover();
    await page.mouse.wheel(0, 2000);
    await expect(list.getByRole("button", { name: /my td 5/ })).toBeInViewport({ ratio: 0.9 });
  });

  test("lights nothing for whoever asked for less motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openPawn(page);
    await page.keyboard.press("Shift+1");
    await dragCanvas(page, { x: 14, y: 16 }, { x: 24, y: 26 }, { holds: true });
    await expectCurrent(page);

    await expect(line(page, "gTd0 = ")).toHaveClass(/cm-lit/);
    await expect(line(page, "gTd0 = ")).toHaveCSS("animation-duration", "0s");
    await page.mouse.up();
  });

  test("waits for a drag among thousands to end, and says that it is behind until then", async ({ page }) => {
    test.slow();
    await setTextDraws(page, Array.from({ length: 2304 }, (_, index) => ({ name: `td${index}`, text: `T${index}`, scope: index < 2048 ? EScope.GLOBAL : EScope.PLAYER, position: { x: index % 48 * 13, y: Math.floor(index / 48) * 9 }, letterSize: { x: 0.2, y: 0.8 } })));

    // On a computer slow enough for the code to take longer than the canvas waits, whatever the test runs on.
    const session = await page.context().newCDPSession(page);

    await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await openPawn(page);

    const before = await readPawn(page);

    await dragCanvas(page, { x: 2, y: 4 }, { x: 60, y: 60 }, { holds: true });
    await expect(page.getByText("Behind the change")).toBeVisible();
    expect(await readPawn(page)).toBe(before);
    expect(before).not.toBe(await write(page));

    await page.mouse.up();
    await expectCurrent(page);
    await expect(page.getByText("Behind the change")).toBeHidden();
  });
});
