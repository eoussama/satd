import type { Locator, Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { codeField, openPawn, openText, readPawn, readText, SCRIPT_FIELD } from "./helpers/code.helper.ts";
import { addTextDraw, readSteps } from "./helpers/document.helper.ts";
import { command } from "./helpers/menu.helper.ts";
import { changeGold, followGold, readColors } from "./helpers/palette.helper.ts";
import { openEditor, openRecent, pickFromMenu, renameDocument, tab, toast, waitUntilSaved } from "./helpers/project.helper.ts";



const [GOLD, RED] = ["f2c14eff gold", "ff0000ff gold"];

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
    await pickFromMenu(page, "New project");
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

    const named = "// Los Santos\n#define COLOR_GOLD 0xF2C14EFF\n\nnew Text:TextDraw1;\n";
    const readClipboard = async (): Promise<string> => page.evaluate<string>("navigator.clipboard.readText()");

    await openPawn(page);
    await expect.poll(async () => readPawn(page)).toContain("TextDrawColour(TextDraw1, 0xF2C14EFF);");

    await page.getByRole("button", { name: "Options of the code" }).click();
    await page.getByRole("group", { name: "Palette colors" }).getByRole("button", { name: "Names" }).click();
    await expect.poll(async () => readPawn(page)).toContain(named);
    await expect(codeField(page, SCRIPT_FIELD)).toContainText("TextDrawColour(TextDraw1, COLOR_GOLD);");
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
    await expect(codeField(dialog, SCRIPT_FIELD)).toContainText("#define COLOR_GOLD 0xFF0000FF");
    await dialog.getByRole("button", { name: "Copy", exact: true }).click();
    await expect.poll(readClipboard).toBe(code.replace("0xF2C14EFF", "0xFF0000FF"));

    // It is kept with the project, and set from the command menu as well.
    await page.keyboard.press("Escape");
    await waitUntilSaved(page);
    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await expect.poll(async () => readPawn(page)).toContain("COLOR_GOLD");
    await command(page, "palette colors", /^Palette colors/);
    await page.keyboard.type("values");
    await page.keyboard.press("Enter");
    await expect.poll(async () => readPawn(page)).not.toContain("COLOR_GOLD");
  });

  test("come in with a script that has names for its colors, in the step of the import, and go out under those names again", async ({ page }) => {
    await pickFromMenu(page, "New project");
    await pickFromMenu(page, /^Import from Pawn/);
    await codeField(page).fill("#define COLOR_GOLD 0x00FF00FF\n#define C_INK 0x10141FFF\nnew Text:gTitle;\ngTitle = TextDrawCreate(320.0, 136.0, \"Weapon shop\");\nTextDrawColor(gTitle, COLOR_GOLD);\nTextDrawBackgroundColor(gTitle, (C_INK & 0xFFFFFF00) | 0x80);\n");

    const colors = page.getByRole("region", { name: "Named colors" });

    await expect(colors.getByRole("listitem")).toHaveText(["gold0x00FF00FF", "C_INK0x10141FFF"]);
    await expect(colors.getByRole("switch", { name: "As a palette" })).toBeChecked();
    await page.getByRole("button", { name: "Add to the document" }).click();
    await expect.poll(async () => readColors(page)).toEqual(["00ff00ff gold"]);

    await openText(page);
    await expect.poll(async () => readText(page)).toContain("@palette Script {\n  $gold: #00FF00FF;\n  $C_INK: #10141FFF;\n}\n");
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

  test("are copied as text from the command menu, and pasted on the canvas in another browser are among its palettes", async ({ page, browser, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await command(page, "copy los santos", /^Copy Los Santos as text/);
    await expect(toast(page, "Copied Los Santos as text. Pasted in SATD, it is among the palettes there.")).toBeVisible();

    const text = await page.evaluate<string>("navigator.clipboard.readText()");

    expect(text).toBe("@palette \"Los Santos\" {\n  $gold: #F2C14EFF;\n  $ink: #10141FFF;\n}\n");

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
