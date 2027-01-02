import type { Locator, Page } from "@playwright/test";

import { expect, test } from "@playwright/test";
import { EFont } from "@satd/model";

import { codeField, openPawn, openText, readPawn, readText, SCRIPT_FIELD } from "./helpers/code.helper.ts";
import { addTextDraw, canvasToWindow, layer, property, readSteps, readTextDraws, setTextDraws } from "./helpers/document.helper.ts";
import { command } from "./helpers/menu.helper.ts";
import { changeGold, followGold, keepShop, readColors, readPalettes } from "./helpers/palette.helper.ts";
import { openEditor, openRecent, pickFromMenu, renameDocument, tab, toast, waitUntilSaved } from "./helpers/project.helper.ts";
import { beginEmpty, beginProject } from "./helpers/start.helper.ts";
import { readTextDraw } from "./helpers/tool.helper.ts";



const [GOLD, RED, WHITE] = ["f2c14eff gold", "ff0000ff gold", "e1e1e1ff"];

/**
 * @description
 * Find the section of the palettes, which shows while nothing is selected
 *
 * @param page - The page the editor is on
 * @returns The section
 */
function section(page: Page): Locator {
  return page.getByRole("region", { name: "Palettes" });
}

/**
 * @description
 * Find the swatch that opens the picker of the text color of what is selected
 *
 * @param page - The page the editor is on
 * @returns The swatch
 */
function swatch(page: Page): Locator {
  return page.getByRole("button", { name: "Pick the color", exact: true });
}

/**
 * @description
 * Find the picker of that color once it is open
 *
 * @param page - The page the editor is on
 * @returns The picker
 */
function picker(page: Page): Locator {
  return page.getByRole("dialog", { name: "Color" });
}

test.describe("palettes", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
    await addTextDraw(page);
    await renameDocument(page, "Shop");
    await followGold(page);
    await waitUntilSaved(page);
  });

  /**
   * @description
   * Open a project of its own with one text that follows the gold, on a tab beside the others
   *
   * @param page - The page the editor is on
   * @param name - What it is called
   * @returns A promise that settles once the browser has it
   */
  async function openBeside(page: Page, name: string): Promise<void> {
    await beginProject(page);
    await addTextDraw(page);
    await renameDocument(page, name);
    await followGold(page);
    await waitUntilSaved(page);
  }

  test("have a color that is changed change in every tab and window, and go back with one undo", async ({ page, context }) => {
    await openBeside(page, "Bank");

    const other = await context.newPage();

    await other.goto("/");
    await other.getByRole("alertdialog", { name: /is open in another window/ }).getByRole("button", { name: "New project" }).click();
    await beginEmpty(other);
    await addTextDraw(other);
    await renameDocument(other, "Menu");
    await followGold(other);
    await waitUntilSaved(other);

    const steps = await readSteps(other);

    await changeGold(page, 0xFF0000FF);
    expect(await readColors(page)).toEqual([RED]);
    await expect.poll(async () => readColors(other)).toEqual([RED]);
    expect(await readSteps(other)).toBe(steps + 1);
    await tab(page, "Shop").click();
    expect(await readColors(page)).toEqual([RED]);
    await tab(page, "Bank").click();

    await page.keyboard.press("ControlOrMeta+z");
    expect(await readColors(page)).toEqual([GOLD]);
    await expect.poll(async () => readColors(other)).toEqual([GOLD]);
    expect(await readSteps(other)).toBe(steps);
    await tab(page, "Shop").click();
    expect(await readColors(page)).toEqual([GOLD]);
    await tab(page, "Bank").click();

    await page.keyboard.press("ControlOrMeta+Shift+z");
    await expect.poll(async () => readColors(other)).toEqual([RED]);

    // What came from the other window is taken back in this one alone.
    await other.getByRole("application", { name: "Canvas" }).focus();
    await other.keyboard.press("ControlOrMeta+z");
    expect(await readColors(other)).toEqual([GOLD]);
    expect(await readColors(page)).toEqual([RED]);

    // It is all there again once the windows are opened anew.
    await waitUntilSaved(page);
    await waitUntilSaved(other);
    await page.reload();
    await other.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await expect(other.getByRole("img", { name: "Game screen" })).toBeVisible();
    expect([await readColors(page), await readColors(other)]).toEqual([[RED], [GOLD]]);
  });

  test("have a color change in a tab that was not gone to since the editor was opened anew", async ({ page }) => {
    await openBeside(page, "Bank");
    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await changeGold(page, 0xFF0000FF);
    await tab(page, "Shop").click();
    await expect(tab(page, "Shop")).toHaveAttribute("aria-selected", "true");
    await expect.poll(async () => readColors(page)).toEqual([RED]);

    // It is a step of its own there, and is kept.
    await page.keyboard.press("ControlOrMeta+z");
    expect(await readColors(page)).toEqual([GOLD]);
    await page.keyboard.press("ControlOrMeta+Shift+z");
    await waitUntilSaved(page);
    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    expect(await readColors(page)).toEqual([RED]);
  });

  test("are in the browser as the project has them when the page is left while a color of one is dragged", async ({ page }) => {
    await page.keyboard.press("Escape");
    await section(page).getByRole("button", { name: /^Los Santos, / }).click();
    await section(page).getByText("gold", { exact: true }).click();

    const hue = (await page.getByRole("dialog", { name: "gold" }).getByRole("slider", { name: "Hue" }).boundingBox())!;

    await page.mouse.move(hue.x + 20, hue.y + 8);
    await page.mouse.down();
    await page.mouse.move(hue.x + hue.width / 2, hue.y + 8, { steps: 4 });
    await expect.poll(async () => readColors(page)).not.toEqual([GOLD]);

    const colors = await readColors(page);

    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    expect(await readColors(page)).toEqual(colors);
    expect(await readPalettes(page)).toEqual([expect.stringContaining(`gold ${colors[0]?.split(" ")[0]}`)]);
    await expect(page.getByText("This browser has other colors for Los Santos.")).toHaveCount(0);
  });

  test("leave a project alone that was closed as a color was changed", async ({ page }) => {
    await openBeside(page, "Bank");
    await tab(page, "Shop").click();
    await pickFromMenu(page, /^Close project/);
    await expect(tab(page, "Shop")).toHaveCount(0);
    await changeGold(page, 0xFF0000FF);
    await waitUntilSaved(page);
    await openRecent(page, "Shop");
    await expect(tab(page, "Shop")).toHaveAttribute("aria-selected", "true");
    expect(await readColors(page)).toEqual([GOLD]);
  });

  test("have the text beside the canvas say the color they come to, and go on being followed as something else is typed", async ({ page }) => {
    const content = await openText(page);

    await changeGold(page, 0xFF0000FF);
    await expect.poll(async () => readText(page)).toContain("#FF0000");
    await content.locator(".cm-line").filter({ hasText: "text:" }).click();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("outline: 1;");
    await expect.poll(async () => readText(page)).toContain("outline: 1;");
    expect(await readColors(page)).toEqual([RED]);
  });

  test("are typed in the text, where a name that is typed over is taken with all that has it once the caret leaves its line", async ({ page }) => {
    const content = await openText(page);
    const line = (text: string): Locator => content.locator(".cm-line").filter({ hasText: text });

    // The browser's palette came into the text with the color that follows it.
    await expect.poll(async () => readText(page)).toContain("@palette \"Los Santos\" {\n  $gold: #F2C14EFF;");

    await line("$gold: #F2C14EFF").click();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("$mint: #5FD3A1;");
    await line("text:").click();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("box-color: $mi");
    await page.getByRole("option", { name: /^\$mint/ }).click();
    await page.keyboard.type(" 128;");
    await expect.poll(async () => readText(page)).toContain("  box-color: $mint 128;\n");
    await expect.poll(async () => page.evaluate("window.__SATD__.document.getState().history.present.state.textdraws[0].boxColor")).toBe(0x5FD3A180);

    // Half a name is no name yet: what follows the color is as it was, and so is its line.
    await line("$gold: #F2C14EFF").locator("span").first().dblclick();
    await page.keyboard.type("am");
    await expect.poll(async () => readText(page)).toContain("  $am: #F2C14EFF;");
    await page.waitForTimeout(300);
    expect(await readText(page)).toContain("  color: $gold;");
    expect(await readColors(page)).toEqual([GOLD]);
    await page.keyboard.type("ber");
    await page.keyboard.press("ArrowDown");
    await expect.poll(async () => readText(page)).toContain("  color: $amber;");
    expect(await readColors(page)).toEqual([GOLD]);
  });

  test("have what is typed in one come to the other tabs once the caret has left it, and go back with one undo", async ({ page }) => {
    await openBeside(page, "Bank");

    const content = await openText(page);
    const readKept = async (): Promise<unknown> => page.evaluate("window.__SATD__.palette.getState().palettes[0].colors[0].color.toString(16)");

    await content.locator(".cm-line").filter({ hasText: "$gold: #F2C14EFF" }).click();
    await page.keyboard.press("Home");
    await page.keyboard.press("Shift+End");
    await page.keyboard.type("$gold: #FF0000FF;");
    await expect.poll(async () => readColors(page)).toEqual([RED]);
    expect(await readKept()).toBe("f2c14eff");

    await content.locator(".cm-line").filter({ hasText: "text:" }).click();
    await expect.poll(readKept).toBe("ff0000ff");
    await tab(page, "Shop").click();
    await expect.poll(async () => readColors(page)).toEqual([RED]);
    await tab(page, "Bank").click();
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("ControlOrMeta+z");
    await expect.poll(async () => readColors(page)).toEqual([GOLD]);
    expect(await readKept()).toBe("f2c14eff");
  });

  test("are said to be others in the browser for no moment of the typing, and are once another window made them so", async ({ page, context }) => {
    const notice = page.getByRole("note", { name: "Palettes with other colors" });
    const line = section(page).getByText("Not as in this browser.");
    const content = await openText(page);
    const type = async (color: string): Promise<void> => {
      await content.locator(".cm-line").filter({ hasText: "$gold: " }).click();
      await page.keyboard.press("Home");
      await page.keyboard.press("Shift+End");
      await page.keyboard.type(`$gold: #${color};`);
    };

    await page.evaluate("window.__SATD__.document.getState().select([])");
    await type("FF0000");
    await expect.poll(async () => readColors(page)).toEqual([RED]);
    await page.waitForTimeout(500);
    expect(await readPalettes(page)).toEqual(["Los Santos: gold f2c14eff, ink 10141fff"]);
    await expect(section(page).getByRole("button", { name: "Los Santos, 2 colors" })).toBeVisible();
    await expect(notice).toHaveCount(0);
    await expect(line).toHaveCount(0);

    await content.locator(".cm-line").filter({ hasText: "@name" }).click();
    await expect.poll(async () => readPalettes(page)).toEqual(["Los Santos: gold ff0000ff, ink 10141fff"]);
    await expect(notice).toHaveCount(0);
    await expect(line).toHaveCount(0);

    // Another window has it otherwise from now on, with the caret still in the block.
    const other = await context.newPage();

    await other.goto("/");
    await other.getByRole("alertdialog", { name: /is open in another window/ }).getByRole("button", { name: "New project" }).click();
    await beginEmpty(other);
    await addTextDraw(other);
    await type("00FF00");
    await expect.poll(async () => readColors(page)).toEqual(["00ff00ff gold"]);
    await expect(notice).toHaveCount(0);
    await changeGold(other, 0x0000FFFF);
    await expect(notice).toContainText("This browser has other colors for Los Santos.");
    await page.evaluate("window.__SATD__.document.getState().select([])");
    await expect(line).toBeVisible();
    await content.locator(".cm-line").filter({ hasText: "@name" }).click();
    expect(await readColors(page)).toEqual(["00ff00ff gold"]);
    await expect(notice).toBeVisible();

    // The text goes along with the button as well, and says nothing else of it.
    await notice.getByRole("button", { name: "Use them" }).click();
    await expect.poll(async () => readText(page)).toContain("  $gold: #0000FFFF;");
    expect(await readColors(page)).toEqual(["0000ffff gold"]);
    await expect(notice).toHaveCount(0);
    await expect(line).toHaveCount(0);
  });

  test("are in the text and in the code at once, whatever makes them, takes that back, or takes what follows them to another project", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await beginProject(page);
    await setTextDraws(page, [
      { name: "title", text: "Weapon shop", color: 0x5FD3A1FF, position: { x: 120, y: 120 } },
      { name: "price", text: "$1,200", color: 0x5FD3A180, position: { x: 120, y: 160 } },
    ]);

    const content = await openText(page);
    const canvas = page.getByRole("application", { name: "Canvas" });

    // A name of the user's own is the name of the color, and its line goes into the palette with the comment behind it.
    await content.click();
    await page.keyboard.press("ControlOrMeta+Home");
    await page.keyboard.type("$mint: #5FD3A1; // fresh\n");
    await content.locator(".cm-line").filter({ hasText: "color: #5FD3A1FF;" }).click();
    await page.keyboard.press("Home");
    await page.keyboard.press("Shift+End");
    await page.keyboard.type("color: $mint;");
    await canvas.focus();

    const before = await readText(page);

    await command(page, "make a palette of", /^Make a palette of this project's colors/);
    await expect(section(page).getByRole("textbox", { name: "Name of the palette" })).toBeFocused();
    await page.keyboard.type("Shop");
    await page.keyboard.press("Enter");
    await expect.poll(async () => readText(page)).toContain("@palette Shop {\n  $mint: #5FD3A1; // fresh\n}\n");
    expect((await readText(page)).split("\n").filter(line => line.includes(" color:")).map(line => line.trim())).toEqual(["color: $mint;", "color: $mint 128;"]);

    await canvas.focus();
    await page.keyboard.press("ControlOrMeta+z");
    await expect.poll(async () => readText(page)).toBe(before);
    await page.keyboard.press("ControlOrMeta+Shift+z");
    await expect.poll(async () => readText(page)).toContain("@palette Shop {");

    // The code is written by the same names, and goes along with a value that is given in the command menu.
    await openPawn(page);
    await command(page, "palette colors names", /^Palette colors: Names/);
    await command(page, "mint", /^mint/);
    await page.keyboard.type("FF0000");
    await page.keyboard.press("Enter");
    await expect.poll(async () => readPawn(page)).toContain("// Shop\n#define TD_COLOR_MINT 0xFF0000FF\n");
    expect(await readPawn(page)).toContain("TextDrawColour(price, (TD_COLOR_MINT & 0xFFFFFF00) | 0x80);");

    // What is pasted in another project follows there, and brings the palette into its text.
    await canvas.focus();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("ControlOrMeta+c");
    await beginProject(page);
    await canvas.focus();
    await page.keyboard.press("ControlOrMeta+v");
    await expect.poll(async () => readColors(page)).toEqual(["ff0000ff mint", "ff000080 mint"]);
    await openText(page);
    await expect.poll(async () => readText(page)).toContain("@palette Shop {\n  $mint: #FF0000FF;\n}\n");
  });

  test("stay as they are in the browser and in the other tabs once the answer of a chat is pasted over all of the text", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openBeside(page, "Bank");

    const content = await openText(page);
    const answer = "@name \"Vault\";\n\n@palette Vault {\n  $blue: #0044FF;\n  $snow: #FFFFFF;\n}\n\ndoor {\n  text: \"Vault\";\n  color: $blue;\n}\n";
    const readKept = async (): Promise<unknown> => page.evaluate("window.__SATD__.palette.getState().palettes.map(({ name, colors }) => [name, ...colors.map(color => color.name)].join(' '))");

    await expect.poll(async () => readText(page)).toContain("$gold: #F2C14EFF;");
    await page.evaluate(`navigator.clipboard.writeText(${JSON.stringify(answer)})`);
    await content.click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("ControlOrMeta+v");
    await expect.poll(async () => readColors(page)).toEqual(["0044ffff blue"]);
    await tab(page, "Shop").click();
    await expect.poll(async () => readColors(page)).toEqual([GOLD]);
    expect(await readKept()).toEqual(["Los Santos gold ink"]);
  });

  test("have a color that is picked in the text, and one typed after an undo, come to the browser too", async ({ page }) => {
    const content = await openText(page);
    const readKept = async (): Promise<unknown> => page.evaluate("window.__SATD__.palette.getState().palettes[0].colors[0].color.toString(16)");
    const gold = content.locator(".cm-line").filter({ hasText: "$gold: " });

    // The caret is somewhere else, and stays there.
    await content.locator(".cm-line").filter({ hasText: "text:" }).click();
    await gold.getByRole("button", { name: "Pick this color" }).click();
    await page.getByRole("button", { name: /^White/ }).click();
    await page.keyboard.press("Escape");
    await expect.poll(readKept).toBe("ffffffff");
    expect(await readColors(page)).toEqual(["ffffffff gold"]);

    await gold.click();
    await page.keyboard.press("Home");
    await page.keyboard.press("Shift+End");
    await page.keyboard.type("$gold: #FF0000FF;");
    await page.keyboard.press("ControlOrMeta+z");
    await expect.poll(async () => readColors(page)).toEqual(["ffffffff gold"]);
    await page.keyboard.press("ControlOrMeta+Shift+z");
    await expect.poll(async () => readColors(page)).toEqual([RED]);
    await page.keyboard.press("Home");
    await page.keyboard.press("Shift+End");
    await page.keyboard.type("$gold: #F2C14EFF;");
    await expect.poll(async () => readColors(page)).toEqual([GOLD]);

    // Closing the panel takes the caret out of the block as well.
    await page.keyboard.press("ControlOrMeta+j");
    await expect.poll(readKept).toBe("f2c14eff");
  });

  test("are in the code by their names once that is asked for, the same beside the canvas, in the dialog and on the clipboard", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);

    const named = "// Los Santos\n#define TD_COLOR_GOLD 0xF2C14EFF\n\nnew Text:TextDraw1;\n";
    const readClipboard = async (): Promise<string> => page.evaluate<string>("navigator.clipboard.readText()");

    await openPawn(page);
    await expect.poll(async () => readPawn(page)).toContain("TextDrawColour(TextDraw1, 0xF2C14EFF);");

    await page.getByRole("button", { name: "Options of the code" }).click();
    await page.getByRole("group", { name: "Palette colors" }).getByRole("button", { name: "Names" }).click();
    await expect.poll(async () => readPawn(page)).toContain(named);
    await expect(codeField(page, SCRIPT_FIELD)).toContainText("TextDrawColour(TextDraw1, TD_COLOR_GOLD);");
    await page.keyboard.press("Escape");

    const code = await readPawn(page);

    await page.getByRole("button", { name: "Copy as Pawn" }).click();
    await expect.poll(readClipboard).toBe(code);

    // The line above follows the color, with nothing else in the code another.
    await changeGold(page, 0xFF0000FF);
    await expect.poll(async () => readPawn(page)).toBe(code.replace("0xF2C14EFF", "0xFF0000FF"));

    await page.keyboard.press("ControlOrMeta+e");

    const dialog = page.getByRole("dialog", { name: "Export to Pawn" });

    await expect(dialog.getByRole("button", { name: "Names" })).toHaveAttribute("aria-pressed", "true");
    await expect(codeField(dialog, SCRIPT_FIELD)).toContainText("#define TD_COLOR_GOLD 0xFF0000FF");
    await dialog.getByRole("button", { name: "Copy", exact: true }).click();
    await expect.poll(readClipboard).toBe(code.replace("0xF2C14EFF", "0xFF0000FF"));

    // It is kept with the project, and set from the command menu as well.
    await page.keyboard.press("Escape");
    await waitUntilSaved(page);
    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await expect.poll(async () => readPawn(page)).toContain("TD_COLOR_GOLD");
    await command(page, "palette colors", /^Palette colors/);
    await page.keyboard.type("values");
    await page.keyboard.press("Enter");
    await expect.poll(async () => readPawn(page)).not.toContain("COLOR_GOLD");
  });

  test("come in with a script that has names for its colors, in the step of the import, and go out under those names again", async ({ page }) => {
    await beginProject(page);
    await pickFromMenu(page, /^Import from Pawn/);
    await codeField(page).fill("#define COLOR_GOLD 0x00FF00FF\n#define C_INK 0x10141FFF\nnew Text:gTitle;\ngTitle = TextDrawCreate(320.0, 136.0, \"Weapon shop\");\nTextDrawColor(gTitle, COLOR_GOLD);\nTextDrawBackgroundColor(gTitle, (C_INK & 0xFFFFFF00) | 0x80);\n");

    const colors = page.getByRole("region", { name: "Named colors" });

    await expect(colors.getByRole("listitem")).toHaveText(["COLOR_GOLD0x00FF00FF", "C_INK0x10141FFF"]);
    await expect(colors.getByRole("switch", { name: "As a palette" })).toBeChecked();
    await page.getByRole("button", { name: "Add to the document" }).click();
    await expect.poll(async () => readColors(page)).toEqual(["00ff00ff COLOR_GOLD"]);

    await openText(page);
    await expect.poll(async () => readText(page)).toContain("@palette Script {\n  $COLOR_GOLD: #00FF00FF;\n  $C_INK: #10141FFF;\n}\n");
    expect(await readText(page)).toContain("  background-color: $C_INK 128;");

    await openPawn(page);
    await page.getByRole("button", { name: "Options of the code" }).click();
    await page.getByRole("group", { name: "Palette colors" }).getByRole("button", { name: "Names" }).click();
    await expect.poll(async () => readPawn(page)).toContain("// Script\n#define COLOR_GOLD 0x00FF00FF\n#define C_INK 0x10141FFF\n\nnew Text:gTitle;\n");
    await page.keyboard.press("Escape");

    // The palettes of the browser are what they were, and one undo takes it all back.
    expect(await page.evaluate("window.__SATD__.palette.getState().palettes.length")).toBe(1);
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("ControlOrMeta+z");
    await expect.poll(async () => page.evaluate("window.__SATD__.document.getState().history.present.state.palettes.length")).toBe(0);
  });

  test("are copied as text from their menu and from the command menu, and pasted on the canvas in another browser are among its palettes", async ({ page, browser, context }) => {
    const text = "@palette \"Los Santos\" {\n  $gold: #F2C14EFF;\n  $ink: #10141FFF;\n}\n";
    const readClipboard = async (): Promise<string> => page.evaluate<string>("navigator.clipboard.readText()");

    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await command(page, "copy los santos", /^Copy Los Santos as text/);
    await expect(toast(page, "Copied Los Santos as text. Pasted in SATD, it is among the palettes there.")).toBeVisible();
    await expect.poll(readClipboard).toBe(text);

    await page.evaluate("navigator.clipboard.writeText('')");
    await page.keyboard.press("Escape");
    await section(page).getByRole("button", { name: "More of Los Santos" }).press("Enter");
    await page.getByRole("menuitem", { name: "Copy as text" }).click();
    await expect.poll(readClipboard).toBe(text);
    await expect(section(page).getByRole("button", { name: "More of Los Santos" })).toBeFocused();

    const elsewhere = await browser.newContext({ permissions: ["clipboard-read", "clipboard-write"] });
    const other = await elsewhere.newPage();

    await openEditor(other);
    await other.evaluate(`navigator.clipboard.writeText(${JSON.stringify(text)})`);
    await other.getByRole("application", { name: "Canvas" }).focus();
    await other.keyboard.press("ControlOrMeta+v");
    await expect(toast(other, "Added Los Santos to the palettes of this browser.")).toBeVisible();
    expect(await other.evaluate("window.__SATD__.palette.getState().palettes.map(({ name, colors }) => [name, colors.length])")).toEqual([["Los Santos", 2]]);

    // Pasted in the text it is of that text, and the one of the browser it is the very same as.
    const field = await openText(other);

    await field.click();
    await other.keyboard.press("ControlOrMeta+End");
    await other.keyboard.press("ControlOrMeta+v");
    await expect.poll(async () => readText(other)).toContain("$gold: #F2C14EFF;");
    await expect.poll(async () => other.evaluate("window.__SATD__.document.getState().history.present.state.palettes[0]?.id === window.__SATD__.palette.getState().palettes[0].id")).toBe(true);
    await elsewhere.close();
  });
});

test.describe("the color of a palette", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
    await keepShop(page);
    await setTextDraws(page, [
      { name: "title", text: "MMMM", font: EFont.PRICEDOWN, position: { x: 120, y: 120 }, letterSize: { x: 1.5, y: 6 }, shadow: 0 },
      { name: "back", text: "_", useBox: true, boxColor: 0x10141FE0, position: { x: 100, y: 220 }, letterSize: { x: 0, y: 10 }, textSize: { x: 300, y: 0 } },
      { name: "icon", font: EFont.SPRITE, text: "LD_SPAC:white", position: { x: 400, y: 200 }, textSize: { x: 60, y: 60 } },
    ]);
  });

  test("is followed once it is picked, shows by its name and a round swatch, and is let go of with the color kept, a step each", async ({ page }) => {
    await layer(page, "title").click();

    const steps = await readSteps(page);

    await swatch(page).click();
    await expect(picker(page).getByText("Not from a palette")).toBeVisible();
    await picker(page).getByRole("button", { name: "gold, 0xF2C14EFF" }).click();
    await expect(property(page, "Color")).toHaveValue("gold");
    await expect(picker(page).getByRole("button", { name: "gold, 0xF2C14EFF" })).toHaveAttribute("aria-pressed", "true");
    await expect(swatch(page)).toHaveCSS("border-radius", /^(?!6px)/);
    expect((await readTextDraw(page, "title")).named).toEqual({ color: { palette: "shop", color: "gold" } });

    await picker(page).getByRole("button", { name: "Let go of gold, and keep the color" }).click();
    await expect(property(page, "Color")).toHaveValue("0xF2C14EFF");
    await expect(picker(page).getByText("Not from a palette")).toBeVisible();
    expect(await readSteps(page)).toBe(steps + 2);

    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Undo" })).toBeEnabled();
    await page.getByRole("button", { name: "Undo" }).hover();
    await expect(page.locator("[data-slot=tooltip-content]")).toContainText("Undo Let go of gold");
    await page.keyboard.press("ControlOrMeta+z");
    await expect(property(page, "Color")).toHaveValue("gold");
    await page.keyboard.press("ControlOrMeta+z");
    await expect(property(page, "Color")).toHaveValue("0xE1E1E1FF");
  });

  test("goes on being followed as its alpha is dragged, and is free with the first pixel of another hue, while nothing in the picker moves", async ({ page }) => {
    await layer(page, "title").click();
    await swatch(page).click();
    await picker(page).getByRole("button", { name: /^gold/ }).click();

    const [alpha, hue] = [(await picker(page).getByRole("slider", { name: "Alpha" }).boundingBox())!, (await picker(page).getByRole("slider", { name: "Hue" }).boundingBox())!];

    await page.mouse.move(alpha.x + alpha.width / 4, alpha.y + 8);
    await page.mouse.down();
    await page.mouse.move(alpha.x + alpha.width / 2, alpha.y + 8, { steps: 4 });
    await expect(property(page, "Color")).toHaveValue("gold 50%");
    await page.mouse.up();
    await page.mouse.move(alpha.x + alpha.width / 2, alpha.y + 8);
    await page.mouse.down();
    await page.mouse.move(alpha.x + alpha.width + 20, alpha.y + 8, { steps: 4 });
    await page.mouse.up();
    expect((await readTextDraw(page, "title")).named).toEqual({ color: { palette: "shop", color: "gold" } });

    await page.mouse.move(hue.x + hue.width / 2, hue.y + 8);
    await page.mouse.down();
    await page.mouse.move(hue.x + hue.width / 2 + 30, hue.y + 8, { steps: 4 });
    await expect(property(page, "Color")).toHaveValue(/^0x/);
    await page.mouse.up();
    expect((await readTextDraw(page, "title")).named).toBeUndefined();
    expect(await picker(page).getByRole("slider", { name: "Hue" }).boundingBox()).toEqual(hue);
  });

  test("is picked from the keyboard alone: one stop for a palette, the arrow keys in it, and Escape gives the keys back", async ({ page }) => {
    await page.evaluate("window.__SATD__.document.getState().select(['title'])");
    await swatch(page).focus();
    await page.keyboard.press("Enter");
    await expect(picker(page).getByRole("slider", { name: "Saturation and brightness" })).toBeFocused();

    // The pipette, the two sliders, the way into the palette, and then the palette itself.
    for (let stop = 0; stop < 5; stop++) {
      await page.keyboard.press("Tab");
    }

    await expect(picker(page).getByRole("button", { name: /^gold/ })).toBeFocused();
    await page.keyboard.press("End");
    await expect(picker(page).getByRole("button", { name: /^ink/ })).toBeFocused();
    await page.keyboard.press("Space");
    await expect(property(page, "Color")).toHaveValue("ink");
    await page.keyboard.press("Tab");
    await expect(picker(page).getByRole("button", { name: /^Text color of a new TextDraw/ })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(picker(page).getByRole("button", { name: /^ink/ })).toBeFocused();

    // The first closes the tooltip that says which color has the keys, as everywhere.
    await expect(page.locator("[data-slot=tooltip-content][data-open]")).toHaveText("ink, 0x10141FFF");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await expect(swatch(page)).toBeFocused();
    await expect(picker(page)).toHaveCount(0);
  });

  test("is typed by its name, for one, for several that differ, and for the texts among pictures, and is told apart from what is none", async ({ page }) => {
    await layer(page, "title").click();
    await property(page, "Color").fill("$ink 50%");
    await page.keyboard.press("Enter");
    await expect(property(page, "Color")).toHaveValue("ink 50%");
    expect((await readTextDraw(page, "title")).color).toBe(0x10141F80);

    await property(page, "Color").fill("silver");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("alert")).toHaveText("That is no color and no name in a palette. Write one as 0xRRGGBBAA or #RRGGBB.");
    await page.keyboard.press("Escape");
    await expect(property(page, "Color")).toHaveValue("ink 50%");

    await page.evaluate("window.__SATD__.document.getState().select(['title', 'back', 'icon'])");
    await expect(property(page, "Color")).toHaveAttribute("placeholder", "Mixed");
    await property(page, "Color").fill("GOLD");
    await page.keyboard.press("Enter");
    await expect(property(page, "Color")).toHaveValue("gold");
    expect((await readTextDraws(page)).map(({ named }) => named ?? null)).toEqual([{ color: { palette: "shop", color: "gold" } }, { color: { palette: "shop", color: "gold" } }, null]);
  });

  test("is taken from the canvas with what it follows, and its name is under the magnifier", async ({ page }) => {
    await page.evaluate(`window.__SATD__.document.getState().change("Follow", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.name === "back" ? { ...textdraw, named: { boxColor: { palette: "shop", color: "ink", alpha: 0xE0 } } } : textdraw) }))`);
    await layer(page, "title").click();
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("i");

    const { x, y } = await canvasToWindow(page, { x: 200, y: 280 });

    await page.mouse.move(x, y);
    await expect(page.locator("[data-slot=color-lens]")).toContainText("ink0x10141FE0Box of back");
    await expect(page.locator("[data-slot=announcer]")).toContainText("ink, 0x10141FE0, box of back");
    await page.mouse.click(x, y);
    await expect(property(page, "Color")).toHaveValue("ink 88%");
  });

  test("is made out of the color there is, which follows it, under a name that is typed over the one it has, all as one step", async ({ page }) => {
    await layer(page, "title").click();
    await property(page, "Color").fill("#5FD3A1");
    await page.keyboard.press("Enter");

    const steps = await readSteps(page);

    await swatch(page).click();
    await picker(page).getByRole("button", { name: "Add this color to Los Santos" }).click();

    const name = picker(page).getByRole("textbox", { name: "Name of the color" });

    await expect(name).toBeFocused();
    await expect(name).toHaveValue("green");
    await page.keyboard.type("ink");
    await expect(page.getByRole("alert")).toHaveText("The name ink is taken in Los Santos.");
    await page.keyboard.press("Enter");
    await expect(name).toBeFocused();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("mint");
    await page.keyboard.press("Enter");

    await expect(name).toHaveCount(0);
    await expect(property(page, "Color")).toHaveValue("mint");
    await expect(picker(page).getByRole("slider", { name: "Saturation and brightness" })).toBeFocused();
    await expect(picker(page).getByRole("button", { name: /^Add this color/ })).toHaveCount(0);
    expect(await readSteps(page)).toBe(steps + 1);
    expect(await readPalettes(page)).toEqual(["Los Santos: gold f2c14eff, ink 10141fff, mint 5fd3a1ff"]);

    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(property(page, "Color")).toHaveValue("0x5FD3A1FF");
    expect(await readPalettes(page)).toEqual(["Los Santos: gold f2c14eff, ink 10141fff"]);
  });

  test("keeps the name it was made with where what is typed over that is given up on, which closes nothing", async ({ page }) => {
    await layer(page, "title").click();
    await swatch(page).click();
    await picker(page).getByRole("button", { name: "Add this color to Los Santos" }).click();
    await page.keyboard.type("paper");
    await page.keyboard.press("Escape");
    await expect(picker(page)).toBeVisible();
    await expect(property(page, "Color")).toHaveValue("white");
    await page.keyboard.press("Escape");
    await expect(picker(page)).toHaveCount(0);
  });

  test("is changed wherever it is used with one drag, which goes along on the canvas and is one step in every tab", async ({ page }) => {
    await followGold(page);
    await waitUntilSaved(page);
    await beginProject(page);
    await addTextDraw(page);
    await followGold(page);
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("ControlOrMeta+a");

    const steps = await readSteps(page);

    await swatch(page).click();
    await picker(page).getByRole("button", { name: "Change gold wherever it is used" }).click();
    await expect(picker(page).getByRole("textbox", { name: "Value" })).toBeFocused();
    await expect(picker(page).getByText("Used once here, 3 in other tabs")).toBeVisible();

    const hue = (await picker(page).getByRole("slider", { name: "Hue" }).boundingBox())!;

    await page.mouse.move(hue.x + 60, hue.y + 8);
    await page.mouse.down();
    await page.mouse.move(hue.x + hue.width / 2, hue.y + 8, { steps: 6 });
    expect(await readColors(page)).toEqual(["4ef2f2ff gold"]);
    // Nothing of it is kept before it ends.
    expect(await readPalettes(page)).toEqual(["Los Santos: gold f2c14eff, ink 10141fff"]);
    await page.mouse.up();
    expect(await readPalettes(page)).toEqual(["Los Santos: gold 4ef2f2ff, ink 10141fff"]);
    expect(await readSteps(page)).toBe(steps + 1);
    await expect(property(page, "Color")).toHaveValue("gold");

    await picker(page).getByRole("button", { name: "Back" }).click();
    await expect(picker(page).getByRole("button", { name: "Change gold wherever it is used" })).toBeFocused();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await expect(picker(page)).toHaveCount(0);

    await page.getByRole("tab").first().click();
    await expect.poll(async () => readColors(page)).toEqual(Array.from({ length: 3 }).fill("4ef2f2ff gold"));
    await page.getByRole("tab").nth(1).click();
    await page.getByRole("button", { name: "Undo" }).click();
    expect(await readColors(page)).toEqual([GOLD]);
    await page.getByRole("tab").first().click();
    await expect.poll(async () => readColors(page)).toEqual(Array.from({ length: 3 }).fill(GOLD));
  });

  test("goes back with an undo from where it was dragged, which leaves the picker open, and so does what was made there", async ({ page }) => {
    await layer(page, "title").click();
    await swatch(page).click();
    await picker(page).getByRole("button", { name: /^gold/ }).click();
    await picker(page).getByRole("button", { name: "Change gold wherever it is used" }).click();

    const hue = (await page.getByRole("slider", { name: "Hue" }).boundingBox())!;

    await page.mouse.move(hue.x + hue.width / 3, hue.y + 8);
    await page.mouse.down();
    await page.mouse.move(hue.x + hue.width / 2, hue.y + 8, { steps: 4 });
    await page.mouse.up();
    expect((await readTextDraw(page, "title")).color).not.toBe(0xF2C14EFF);
    await page.keyboard.press("ControlOrMeta+z");
    await expect(picker(page).getByRole("textbox", { name: "Value" })).toHaveValue("0xF2C14EFF");
    expect((await readTextDraw(page, "title")).color).toBe(0xF2C14EFF);
    await page.keyboard.press("ControlOrMeta+Shift+z");
    await expect(picker(page).getByRole("textbox", { name: "Value" })).not.toHaveValue("0xF2C14EFF");

    // What is typed in a field is undone in there, as in any other field.
    await picker(page).getByRole("textbox", { name: "Value" }).click();
    await page.keyboard.type("5");
    await page.keyboard.press("ControlOrMeta+z");
    await expect(picker(page).getByRole("textbox", { name: "Value" })).not.toHaveValue("5");
    expect((await readTextDraw(page, "title")).color).not.toBe(0xF2C14EFF);

    await picker(page).getByRole("button", { name: "Back" }).click();
    await picker(page).getByRole("button", { name: /^Red of/ }).click();
    await picker(page).getByRole("button", { name: "Add this color to Los Santos" }).click();
    await expect(picker(page).getByRole("textbox", { name: "Name of the color" })).toBeFocused();
    await page.keyboard.press("ControlOrMeta+z");
    await expect(picker(page).getByText("Not from a palette")).toBeVisible();
    expect(await readPalettes(page)).toEqual([expect.stringMatching(/^Los Santos: gold \w+, ink 10141fff$/)]);
    await page.keyboard.press("Escape");
    await expect(swatch(page)).toBeFocused();
  });

  test("is taken out of its palette at once, and leaves its color where it was used", async ({ page }) => {
    await followGold(page);
    await layer(page, "title").click();
    await swatch(page).click();
    await picker(page).getByRole("button", { name: "Change gold wherever it is used" }).click();
    await picker(page).getByRole("button", { name: "Delete gold" }).click();

    await expect(picker(page).getByText("Not from a palette")).toBeVisible();
    await expect(picker(page).getByRole("slider", { name: "Saturation and brightness" })).toBeFocused();
    expect(await readColors(page)).toEqual(["f2c14eff", "f2c14eff", "f2c14eff"]);
    expect(await readPalettes(page)).toEqual(["Los Santos: ink 10141fff"]);
  });

  test("is changed to a color that is taken from the canvas, from the page it is changed on", async ({ page }) => {
    await followGold(page);
    await layer(page, "title").click();
    await swatch(page).click();
    await picker(page).getByRole("button", { name: "Change gold wherever it is used" }).click();

    // A letter that is typed in a field is that letter, and the key of the color picker anywhere else.
    await picker(page).getByRole("textbox", { name: "Name of the color" }).fill("");
    await page.keyboard.type("i");
    await expect(picker(page).getByRole("textbox", { name: "Name of the color" })).toHaveValue("i");
    await page.keyboard.press("Escape");
    await picker(page).getByRole("slider", { name: "Hue" }).focus();
    await page.keyboard.press("i");
    await expect(picker(page)).toHaveCount(0);
    await expect(page.locator("[data-slot=tool-status]")).toContainText("Click to take a color for gold of Los Santos.");

    const { x, y } = await canvasToWindow(page, { x: 200, y: 280 });

    await page.mouse.click(x, y);
    await expect.poll(async () => readPalettes(page)).toEqual(["Los Santos: gold 10141fe0, ink 10141fff"]);
    await expect(swatch(page)).toBeFocused();
    await expect(picker(page)).toHaveCount(0);
  });
});

test("the picker of a color says no more of palettes than one quiet line while there are none, which makes the first with that color in it", async ({ page }) => {
  await openEditor(page);
  await addTextDraw(page);
  await swatch(page).click();
  await expect(picker(page).getByText(/palette/i)).toHaveCount(1);
  await picker(page).getByRole("button", { name: "Add to a palette" }).click();
  await expect(picker(page).getByRole("textbox", { name: "Name of the color" })).toBeFocused();
  await page.keyboard.type("paper");
  await page.keyboard.press("Enter");
  await expect(picker(page).getByText("Palette 1").first()).toBeVisible();
  await expect(picker(page).getByRole("button", { name: "Add to a palette" })).toHaveCount(0);
  await expect(property(page, "Color")).toHaveValue("paper");
  expect(await readPalettes(page)).toEqual(["Palette 1: paper e1e1e1ff"]);

  // It is there again for the next project, and once the editor is opened anew.
  await waitUntilSaved(page);
  await page.reload();
  await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
  expect(await readPalettes(page)).toEqual(["Palette 1: paper e1e1e1ff"]);
});

test.describe("the section of the palettes", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
  });

  test("is one line with none, and makes one of the colors of the project, which looks the very same after it", async ({ page }) => {
    await setTextDraws(page, [
      { name: "back", text: "_", useBox: true, boxColor: 0x10141FE0, position: { x: 100, y: 100 }, letterSize: { x: 0, y: 20 }, textSize: { x: 540, y: 0 } },
      { name: "title", text: "Weapon shop", color: 0xF2C14EFF, position: { x: 120, y: 120 } },
      { name: "price", text: "$1,200", color: 0xF2C14EFF, position: { x: 120, y: 160 } },
      { name: "note", text: "Body armor", position: { x: 120, y: 200 } },
    ]);
    await renameDocument(page, "Weapon shop");
    await expect(section(page).getByRole("button")).toHaveCount(1);

    const before = await page.getByRole("main").screenshot();

    await section(page).getByRole("button", { name: "New palette" }).press("Enter");
    await page.getByRole("menuitem", { name: "From this project's colors" }).click();

    const name = section(page).getByRole("textbox", { name: "Name of the palette" });

    await expect(name).toBeFocused();
    await expect(name).toHaveValue("Weapon shop");
    await page.keyboard.type("Shop");
    await page.keyboard.press("Enter");
    await expect(section(page).getByRole("button", { name: "Shop, 2 colors" })).toBeFocused();
    expect(await readPalettes(page)).toEqual(["Shop: yellow f2c14eff, black 10141fe0"]);
    expect((await readTextDraws(page)).map(({ named }) => Object.entries(named ?? {}).map(([field, link]) => `${field} ${link?.color}`).join())).toEqual(["boxColor black", "color yellow", "color yellow", ""]);

    await page.mouse.move(0, 0);
    expect(before.equals(await page.getByRole("main").screenshot())).toBe(true);

    await page.getByRole("button", { name: "Undo" }).hover();
    await expect(page.locator("[data-slot=tooltip-content]")).toContainText("Undo Make a palette");
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(section(page).getByRole("button")).toHaveCount(1);
    expect((await readTextDraws(page)).every(({ named }) => named === undefined)).toBe(true);
  });

  test("says so once the browser has no room left for them, where a project keeps those it uses and the others are as they were the next time", async ({ page }) => {
    await addTextDraw(page);
    await followGold(page);
    await page.keyboard.press("Escape");

    const unkept = section(page).getByText("This browser does not keep changes to palettes. A project keeps those it uses.");

    await expect(section(page).getByRole("button", { name: "Los Santos, 2 colors" })).toBeVisible();
    await expect(unkept).toHaveCount(0);
    await page.evaluate(`(() => {
      for (let size = 2 ** 22; size >= 1; size /= 2) {
        try {
          while (true) localStorage.setItem("full-" + localStorage.length, "x".repeat(size));
        }
        catch {}
      }
    })()`);

    await section(page).getByRole("button", { name: "New palette" }).click();
    await page.getByRole("menuitem", { name: "Empty palette" }).click();
    await page.keyboard.type("Fire department");
    await page.keyboard.press("Enter");
    await changeGold(page, 0xFF0000FF);
    await expect(section(page).getByRole("button", { name: /^Fire department/ })).toBeVisible();
    await expect(unkept).toBeVisible();
    await waitUntilSaved(page);

    await page.reload();
    await expect(section(page).getByRole("button", { name: "Los Santos, 2 colors" })).toBeVisible();
    await expect(section(page).getByRole("button", { name: /^Fire department/ })).toHaveCount(0);
    expect(await readColors(page)).toEqual([RED]);
    expect(await readPalettes(page)).toEqual(["Los Santos: gold f2c14eff, ink 10141fff"]);
  });

  test("lists them closed, and a color of one opens its page beside the panel, level with its row", async ({ page }) => {
    const announcer = page.locator("[data-slot=announcer]");

    await addTextDraw(page);
    await followGold(page);
    // What follows at once is told with it, and what is told of the color is to be of its change alone.
    await expect(announcer).toContainText("Los Santos added");
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("Escape");
    await section(page).getByRole("button", { name: "Los Santos, 2 colors" }).click();

    const row = section(page).getByRole("button", { name: /^gold/ });

    await row.click();

    const dialog = page.getByRole("dialog", { name: "gold" });

    await expect(dialog.getByRole("textbox", { name: "Value" })).toBeFocused();
    await expect.poll(async () => {
      const [box, panel, line] = [(await dialog.boundingBox())!, (await page.locator("[data-panel=side]").boundingBox())!, (await row.boundingBox())!];

      return [panel.x - box.x - box.width, box.y - line.y].map(Math.round);
    }).toEqual([8, 0]);

    await page.keyboard.type("5FD3A1");
    await page.keyboard.press("Enter");
    expect(await readColors(page)).toEqual(["5fd3a1ff gold"]);
    await expect(row).toContainText("0x5FD3A1FF");
    await expect(announcer).toContainText("gold changed, 1 follows it");

    // A click on the row closes it, and one on another goes over to that.
    await row.click();
    await expect(dialog).toHaveCount(0);
    await row.click();
    await section(page).getByRole("button", { name: /^ink/ }).click();
    await expect(page.getByRole("dialog", { name: "ink" })).toBeVisible();
    await expect(dialog).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(section(page).getByRole("button", { name: /^ink/ })).toBeFocused();

    // What is selected on the canvas takes the place of the list, and of the page with it, which is not to open by itself once nothing is selected again.
    await row.click();
    await expect(dialog).toBeVisible();

    const { position } = (await readTextDraws(page))[0]!;
    const { x, y } = await canvasToWindow(page, { x: position.x + 4, y: position.y + 6 });

    await page.mouse.click(x, y);
    await expect(section(page)).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(row).toBeVisible();
    await expect(dialog).toHaveCount(0);
  });

  test("is worked with the keys alone: a palette opens, is renamed and gone, and a color is added, named and gone", async ({ page }) => {
    await keepShop(page);

    const palette = section(page).getByRole("button", { name: /^Los Santos, / });

    await section(page).getByRole("button", { name: "New palette" }).focus();
    await page.keyboard.press("Tab");
    await expect(palette).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(palette).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("F2");
    await page.keyboard.type("Shop");
    await page.keyboard.press("Enter");
    await expect(section(page).getByRole("button", { name: "Shop, 2 colors" })).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(section(page).getByRole("button", { name: "Add a color to Shop" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("textbox", { name: "Name of the color" })).toBeFocused();
    await page.keyboard.type("paper");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
    await expect(section(page).getByRole("button", { name: /^paper/ })).toBeFocused();
    expect(await readPalettes(page)).toEqual(["Shop: gold f2c14eff, ink 10141fff, paper ffffffff"]);
    expect(await readSteps(page)).toBe(2);

    await page.keyboard.press("ArrowUp");
    await expect(section(page).getByRole("button", { name: /^ink/ })).toBeFocused();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Delete ink" }).focus();
    await page.keyboard.press("Enter");
    await expect(section(page).getByRole("button", { name: /^paper/ })).toBeFocused();

    await page.keyboard.press("Shift+Tab");
    await expect(section(page).getByRole("button", { name: "More of Shop" })).toBeFocused();
    await page.keyboard.press("Enter");
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await expect(toast(page, "Deleted Shop. Where it was used the colors stay.")).toBeVisible();
    await expect(section(page).getByRole("button", { name: "New palette" })).toBeFocused();
    expect(await readPalettes(page)).toEqual([]);

    await page.keyboard.press("ControlOrMeta+z");
    expect(await readPalettes(page)).toEqual(["Shop: gold f2c14eff, paper ffffffff"]);
  });

  test("has everything that follows a color go along as it is dragged there, and what is in the panel once it is over", async ({ page }) => {
    await addTextDraw(page);
    await followGold(page);
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("Escape");
    await section(page).getByRole("button", { name: "Los Santos, 2 colors" }).click();
    await section(page).getByRole("button", { name: /^gold/ }).click();

    const steps = await readSteps(page);
    const alpha = (await page.getByRole("slider", { name: "Alpha" }).boundingBox())!;

    await page.mouse.move(alpha.x + alpha.width - 1, alpha.y + 8);
    await page.mouse.down();
    await page.mouse.move(alpha.x - 10, alpha.y + 8, { steps: 6 });
    expect(await readColors(page)).toEqual(["f2c14e00 gold"]);
    await expect(section(page).getByRole("button", { name: /^gold/ })).toContainText("0xF2C14E00");
    await expect(page.getByRole("textbox", { name: "Value" })).toHaveValue("0xF2C14E00");
    await page.mouse.up();
    expect(await readSteps(page)).toBe(steps + 1);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Undo" }).click();
    expect(await readColors(page)).toEqual([GOLD]);
  });
});

test.describe("palettes in the command menu", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
    await setTextDraws(page, [{ name: "title", text: "Weapon shop" }]);
  });

  test("goes to the section and gives it the keys, and makes a palette there whose name is typed at once", async ({ page }) => {
    await command(page, "palettes", /^Palettes/);
    await expect(section(page).getByRole("button", { name: "New palette" })).toBeFocused();

    await layer(page, "title").click();
    await page.keyboard.press("ControlOrMeta+b");
    await command(page, "new palette", /^New palette/);
    await expect(section(page).getByRole("textbox", { name: "Name of the palette" })).toBeFocused();
    await page.keyboard.type("Bank");
    await page.keyboard.press("Enter");
    expect(await readPalettes(page)).toEqual(["Bank: "]);

    await layer(page, "title").click();
    await command(page, "palettes", /^Palettes/);
    await expect(section(page).getByRole("button", { name: "Bank, 0 colors" })).toBeFocused();
  });

  test("follows the gold of a palette from the level of a color, which shows as it is gone through, and changes it from the level of its own", async ({ page }) => {
    await keepShop(page);
    await layer(page, "title").click();

    await command(page, "color", /^Color/);
    await expect(page.getByRole("option").first()).toContainText("gold");
    // The level opens at the color that is set, which is the first of the document, behind the two of the palette.
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await expect.poll(async () => readColors(page)).toEqual([GOLD]);
    await page.keyboard.press("Escape");
    expect(await readColors(page)).toEqual([WHITE]);
    await page.keyboard.press("Enter");
    await page.keyboard.type("gold");
    await expect(page.getByRole("option").first()).toHaveAccessibleName("gold, Los Santos, 0xF2C14EFF");
    await page.keyboard.press("Enter");
    expect(await readColors(page)).toEqual([GOLD]);

    await command(page, "gold", /^gold, Los Santos/);
    await page.keyboard.type("5FD3A1");
    await page.keyboard.press("Enter");
    expect(await readColors(page)).toEqual(["5fd3a1ff gold"]);
    expect(await readPalettes(page)).toEqual(["Los Santos: gold 5fd3a1ff, ink 10141fff"]);
    await page.keyboard.press("ControlOrMeta+z");
    expect(await readColors(page)).toEqual([GOLD]);
  });

  test("gives the number of a color its room beside a palette with a long name, which the text breaks at the edge of its panel", async ({ page }) => {
    const isCut = ({ clientWidth, scrollWidth }: { readonly clientWidth: number; readonly scrollWidth: number }): boolean => scrollWidth > clientWidth;

    await keepShop(page);
    await page.evaluate("window.__SATD__.palette.getState().put('long', { id: 'long', name: 'Los Santos Police Department and the sheriffs of Red County and Flint County', colors: [{ id: 'gold', name: 'gold', color: 0xF2C14EFF }] })");
    await page.evaluate("window.__SATD__.document.getState().change('Color', design => ({ ...design, textdraws: design.textdraws.map(textdraw => ({ ...textdraw, useBox: true, named: { color: { palette: 'long', color: 'gold' }, boxColor: { palette: 'shop', color: 'gold' } } })) }))");

    await page.keyboard.press("ControlOrMeta+k");
    await page.keyboard.type("gold");
    expect(await page.getByRole("option", { name: /^gold, Los Santos Police/ }).getByText("0xF2C14EFF").evaluate(isCut)).toBe(false);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");

    await openText(page);
    await expect.poll(async () => readText(page)).toContain("color: $Los_Santos_Police_Department_and_the_sheriffs_of_Red_County_and_Flint_County.gold;");
    expect(await page.locator(".cm-scroller").evaluate(isCut)).toBe(false);
  });
});

test.describe("a project with other colors than the browser", () => {
  /**
   * @description
   * Find what the stage says of it
   *
   * @param page - The page the editor is on
   * @returns The notice
   */
  const notice = (page: Page): Locator => page.getByRole("note", { name: "Palettes with other colors" });

  test.beforeEach(async ({ page }) => {
    await openEditor(page);
    await addTextDraw(page);
    await renameDocument(page, "Shop");
    await followGold(page);
    await waitUntilSaved(page);
    // It is closed while the palette is changed.
    await page.keyboard.press("Escape");
    await pickFromMenu(page, "Close project");
    await changeGold(page, 0xFF0000FF);
    await openRecent(page, "Shop");
  });

  test("says so over the stage, and is brought to them with one button, as one step", async ({ page }) => {
    await expect(notice(page)).toContainText("This browser has other colors for Los Santos.");
    expect(await readColors(page)).toEqual([GOLD]);

    await notice(page).getByRole("button", { name: "Use them" }).focus();
    await page.keyboard.press("Enter");
    await expect(notice(page)).toHaveCount(0);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    expect(await readColors(page)).toEqual([RED]);

    await page.keyboard.press("ControlOrMeta+z");
    expect(await readColors(page)).toEqual([GOLD]);
    await command(page, "sync colors", /^Use this browser's colors/);
    expect(await readColors(page)).toEqual([RED]);
  });

  test("is left as it is until the palette is changed again, or the project is opened anew", async ({ page }) => {
    await notice(page).getByRole("button", { name: "Dismiss" }).click();
    await expect(notice(page)).toHaveCount(0);

    await beginProject(page);
    await changeGold(page, 0x00FF00FF);
    await tab(page, "Shop").click();
    await expect(notice(page)).toBeVisible();
    await notice(page).getByRole("button", { name: "Dismiss" }).click();
    await expect(notice(page)).toHaveCount(0);

    await page.keyboard.press("Escape");
    await pickFromMenu(page, "Close project");
    await openRecent(page, "Shop");
    await expect(notice(page)).toBeVisible();
  });

  test("says so under the palette, where the project's is put in the place of the browser's, and is what is dragged of it here alone", async ({ page }) => {
    const row = section(page).getByRole("button", { name: /^Los Santos, / });

    await page.keyboard.press("Escape");
    await expect(row).toHaveAccessibleDescription("Not as in this browser.");
    await row.click();
    await section(page).getByRole("button", { name: /^ink/ }).click();
    await page.keyboard.type("0000FF");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
    expect(await readPalettes(page)).toEqual(["Los Santos: gold ff0000ff, ink 10141fff"]);

    await section(page).getByRole("button", { name: "More of Los Santos" }).press("Enter");
    await page.getByRole("menuitem", { name: "Use this one in this browser" }).click();
    expect(await readPalettes(page)).toEqual(["Los Santos: gold f2c14eff, ink 0000ffff"]);
    await expect(row).toHaveAccessibleDescription("");
    await expect(notice(page)).toHaveCount(0);

    await page.keyboard.press("ControlOrMeta+z");
    expect(await readPalettes(page)).toEqual(["Los Santos: gold ff0000ff, ink 10141fff"]);
    await section(page).getByRole("button", { name: "Use those" }).focus();
    await page.keyboard.press("Enter");
    await expect(row).toBeFocused();
    expect(await readColors(page)).toEqual([RED]);
  });

  test("keeps a palette that is deleted while it is closed, which the browser gets back only when it is asked to", async ({ page }) => {
    await page.keyboard.press("Escape");
    await pickFromMenu(page, "Close project");
    await page.getByRole("button", { name: /^Empty project/ }).click();
    await section(page).getByRole("button", { name: "More of Los Santos" }).press("Enter");
    await page.getByRole("menuitem", { name: "Delete" }).click();
    expect(await readPalettes(page)).toEqual([]);
    await openRecent(page, "Shop");
    expect(await readColors(page)).toEqual([GOLD]);
    await expect(notice(page)).toHaveCount(0);

    const row = section(page).getByRole("button", { name: /^Los Santos, / });

    await page.keyboard.press("Escape");
    await expect(row).toHaveAccessibleDescription("Only in this project.");
    await section(page).getByRole("button", { name: "Keep in this browser" }).click();
    await expect(row).toBeFocused();
    expect(await readPalettes(page)).toEqual(["Los Santos: gold f2c14eff, ink 10141fff"]);
    await page.keyboard.press("ControlOrMeta+z");
    expect(await readPalettes(page)).toEqual([]);
    await expect(row).toHaveAccessibleDescription("Only in this project.");
  });
});

test.describe("the hover color of a project", () => {
  /**
   * @description
   * Read the hover color, and what it follows
   *
   * @param page - The page the editor is on
   * @returns The two as a text, such as "f2c14eff gold"
   */
  const readHover = async (page: Page): Promise<string> => page.evaluate<string>("[window.__SATD__.view.getState().hoverColor.toString(16).padStart(8, '0'), window.__SATD__.view.getState().hoverNamed?.color].filter(Boolean).join(' ')");

  test("follows a color of a palette from the preview, goes along with it, and is so once the editor is opened anew", async ({ page }) => {
    await openEditor(page);
    await setTextDraws(page, [{ name: "buy", text: "Buy", selectable: true, textSize: { x: 200, y: 60 } }]);
    await keepShop(page);
    await page.keyboard.press("ControlOrMeta+Enter");

    const preview = page.getByRole("dialog", { name: "Preview" });
    const picker = page.getByRole("dialog", { name: "Hover color" });
    const steps = await readSteps(page);

    await preview.getByRole("button", { name: "Pick the hover color" }).click();
    await expect(picker.getByRole("button", { name: "Take a color from the canvas" })).toHaveCount(0);
    await picker.getByRole("toolbar", { name: "Los Santos" }).getByRole("button", { name: /^gold/ }).click();
    expect(await readHover(page)).toBe(GOLD);
    await expect(preview.getByRole("textbox", { name: "Hover color" })).toHaveValue("gold");
    await expect(preview.getByText("SelectTextDraw(playerid, 0xF2C14EFF);")).toBeVisible();
    expect(await readSteps(page)).toBe(steps);

    // Changed from there, it is changed wherever it is used, and here.
    await picker.getByRole("button", { name: "Change gold wherever it is used" }).click();
    await expect(picker.getByRole("textbox", { name: "Value" })).toBeFocused();
    await expect(picker).toContainText("Used once here");
    await page.keyboard.type("FF0000");
    await page.keyboard.press("Enter");
    expect(await readHover(page)).toBe(RED);

    await page.keyboard.press("Escape");
    await expect(picker).toHaveCount(0);
    await preview.getByRole("button", { name: "Back to editing" }).click();
    await expect(preview).toHaveCount(0);
    await waitUntilSaved(page);
    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    expect(await readHover(page)).toBe(RED);

    await command(page, "hover color ink", /^Hover color: ink/);
    expect(await readHover(page)).toBe("10141fff ink");
    await command(page, "hover color 00FF00FF", /^Hover color: 0x00FF00FF/);
    expect(await readHover(page)).toBe("00ff00ff");
    expect(await page.evaluate("window.__SATD__.document.getState().history.present.state.palettes.length")).toBe(0);
  });

  test("is let go of with its palette as that is taken out of the text, and follows it again where the block is pasted", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openEditor(page);
    await addTextDraw(page);
    await keepShop(page);
    await command(page, "hover color gold", /^Hover color: gold/);

    const content = await openText(page);
    const count = async (): Promise<number> => (await readText(page)).split("@palette").length - 1;

    await expect.poll(count).toBe(1);
    await content.locator(".cm-line").filter({ hasText: "@palette" }).click();
    await page.keyboard.press("Home");

    for (let line = 0; line < 5; line++) {
      await page.keyboard.press("Shift+ArrowDown");
    }

    await page.keyboard.press("ControlOrMeta+x");
    await expect.poll(async () => readHover(page)).toBe("f2c14eff");
    expect(await count()).toBe(0);
    await page.keyboard.press("ControlOrMeta+End");
    await page.keyboard.press("ControlOrMeta+v");
    await expect.poll(async () => readHover(page)).toBe(GOLD);
    expect(await count()).toBe(1);
  });

  test("goes by its name in the line the preview copies where the code has it by that, and by its value everywhere else", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openEditor(page);
    await setTextDraws(page, [{ name: "TD_COLOR_GOLD", text: "Buy", selectable: true, textSize: { x: 200, y: 60 } }]);
    await followGold(page);
    await command(page, "hover color ink", /^Hover color: ink/);
    await command(page, "palette colors names", /^Palette colors: Names/);
    await page.keyboard.press("ControlOrMeta+Enter");

    const preview = page.getByRole("dialog", { name: "Preview" });

    // Nothing in the code follows ink, so the code has no line for it.
    await expect(preview.getByText("SelectTextDraw(playerid, 0x10141FFF);")).toBeVisible();
    await preview.getByRole("textbox", { name: "Hover color" }).fill("$gold 128");
    await page.keyboard.press("Enter");
    await expect(preview.getByRole("textbox", { name: "Hover color" })).toHaveValue("gold 50%");
    await expect(preview.getByText("SelectTextDraw(playerid, (TD_COLOR_GOLD_2 & 0xFFFFFF00) | 0x80);")).toBeVisible();
    await preview.getByRole("button", { name: "Copy the line that starts the selection" }).click();
    await expect.poll(async () => page.evaluate("navigator.clipboard.readText()")).toBe("SelectTextDraw(playerid, (TD_COLOR_GOLD_2 & 0xFFFFFF00) | 0x80);");
    await page.keyboard.press("Escape");

    // It is the very name the code has.
    await openPawn(page);
    await expect.poll(async () => readPawn(page)).toContain("#define TD_COLOR_GOLD_2 0xF2C14EFF");
  });
});
