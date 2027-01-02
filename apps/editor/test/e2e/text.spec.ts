import type { FileChooser, Locator, Page } from "@playwright/test";

import { Buffer } from "node:buffer";
import { readFile, writeFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";

import { codeField, openText, readText, TEXT_FIELD } from "./helpers/code.helper.ts";
import { layer, property, readSelection, readSteps, readTextDraws, setTextDraws } from "./helpers/document.helper.ts";
import { dropFolder } from "./helpers/game.helper.ts";
import { groupRow, readNest } from "./helpers/group.helper.ts";
import { command } from "./helpers/menu.helper.ts";
import { onTab, openEditor, pickFromMenu, renameDocument, saveStatus, tab, toast, waitUntilSaved, withoutFilePickers } from "./helpers/project.helper.ts";
import { beginProject } from "./helpers/start.helper.ts";
import { dragCanvas, readTextDraw } from "./helpers/tool.helper.ts";



const BANK = `// The bank, on the left.
@name "Bank";

$gold: #F2C14E;
$row: 14;   // from one line to the next

@group panel {
  origin: 100 100;

  back {
    letter-size: 0.4 8;
    text-size: 300 0;
    use-box: true;
  }

  /* What the player has. */
  title {
    text: "Bank";
    color: $gold;
  }

  balance { text: "Balance"; position: 0 $row; }
}
`;

/**
 * @description
 * Find the panel of the text
 *
 * @param page - The page the editor is on
 * @returns The panel
 */
function panel(page: Page): Locator {
  return page.getByRole("complementary", { name: "Text" });
}

/**
 * @description
 * Find a line of the text
 *
 * @param page - The page the editor is on
 * @param text - Something it holds
 * @returns The line
 */
function line(page: Page, text: string): Locator {
  return codeField(page, TEXT_FIELD).locator(".cm-line", { hasText: text });
}

/**
 * @description
 * Open the panel, and put a text in it in place of the one of an empty document
 *
 * @param page - The page the editor is on
 * @param source - The text
 * @returns A promise that settles with the field
 */
async function write(page: Page, source: string = BANK): Promise<Locator> {
  const field = await openText(page);

  await field.fill(source);
  await expect.poll(() => readText(page)).toBe(source);

  return field;
}

/**
 * @description
 * Open a file from the File menu, where the browser asks for it through a file input
 *
 * @param page - The page the editor is on
 * @param file - Where the file is, or what it holds
 * @returns A promise that settles once the file was handed to the editor
 */
async function openFile(page: Page, file: Parameters<FileChooser["setFiles"]>[0]): Promise<void> {
  await page.getByRole("button", { name: "File", exact: true }).click();

  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByRole("menuitem", { name: /^Open file/ }).click()]);

  await chooser.setFiles(file);
}

/**
 * @description
 * Read how wide something is
 *
 * @param locator - What to measure
 * @returns How wide it is, in CSS pixels
 */
async function measure(locator: Locator): Promise<{ readonly width: number }> {
  return (await locator.boundingBox())!;
}

test.describe("the keys of the text", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
  });

  test("are the text's as its panel opens with its shortcut, with the caret where it was, and the canvas's once it closes", async ({ page }) => {
    const canvas = page.getByRole("application", { name: "Canvas" });

    await page.keyboard.press("ControlOrMeta+j");
    await page.keyboard.type("b { text: \"Hi\"");
    await expect(codeField(page, TEXT_FIELD)).toBeFocused();
    await expect.poll(async () => (await readTextDraws(page)).map(({ name, text }) => [name, text])).toEqual([["b", "Hi"]]);

    await page.keyboard.press("ControlOrMeta+j");
    await expect(panel(page)).toHaveCount(0);
    await expect(canvas).toBeFocused();

    // Whatever became of the text on the canvas meanwhile, the caret is between the same two letters.
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ControlOrMeta+j");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.type("!");
    await expect.poll(async () => (await readTextDraws(page))[0]?.text).toBe("Hi!");
  });

  test("are the text's when the command menu opens it, and stay where they are when a button does", async ({ page }) => {
    const button = page.getByRole("button", { name: "Code", exact: true });

    await command(page, "toggle text panel", /^Toggle text panel/);
    await page.keyboard.type("tbsm {");
    await expect(codeField(page, TEXT_FIELD)).toBeFocused();
    await expect.poll(async () => (await readTextDraws(page)).map(({ name }) => name)).toEqual(["tbsm"]);

    await button.click();
    await expect(panel(page)).toHaveCount(0);
    await button.click();
    await expect(codeField(page, TEXT_FIELD)).toContainText("tbsm {");
    await expect(codeField(page, TEXT_FIELD)).not.toBeFocused();
    await page.keyboard.press("b");
    await expect(page.locator("[data-slot=tool-status]")).toHaveText(/^Drag to draw a box/);
  });
});

test.describe("the document as text", () => {
  test.beforeEach(async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await withoutFilePickers(page);
    await openEditor(page);
  });

  test("shows beside the canvas once it is asked for, as wide as it was dragged, and is there again after a reload", async ({ page }) => {
    const toggle = page.getByRole("button", { name: "Code", exact: true });

    await setTextDraws(page, [{ name: "title", text: "Bank" }]);
    await expect(panel(page)).toBeHidden();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");

    await toggle.click();
    await expect(codeField(page, TEXT_FIELD)).toContainText("title {");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");

    // It stands at the right of the canvas, so its edge is at its left and makes it narrower to the right.
    const edge = page.getByRole("separator", { name: "Resize text panel" });
    const { width } = await measure(panel(page));
    const { x, y } = await edge.evaluate(element => ({ x: element.getBoundingClientRect().x + element.getBoundingClientRect().width / 2, y: 400 }));

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 60, y, { steps: 5 });
    await page.mouse.up();
    expect((await measure(panel(page))).width).toBe(width - 60);

    await waitUntilSaved(page);
    await page.reload();
    await expect(codeField(page, TEXT_FIELD)).toContainText("title {");
    expect((await measure(panel(page))).width).toBe(width - 60);

    // From the View menu it goes, and with the shortcut it comes back, from inside the text too.
    await page.getByRole("button", { name: "View", exact: true }).click();
    await page.getByRole("menuitemcheckbox", { name: /^Text/ }).click();
    await expect(panel(page)).toBeHidden();
    await page.keyboard.press("Escape");
    await openText(page);
    await codeField(page, TEXT_FIELD).click();
    await page.keyboard.press("ControlOrMeta+j");
    await expect(panel(page)).toBeHidden();
  });

  test("takes the place of the side panel in a window that has no room for both, and leaves the canvas its own", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 700 });
    await openText(page);
    await expect(page.getByRole("complementary", { name: "Properties" })).toBeVisible();
    expect((await measure(page.getByRole("main"))).width).toBeGreaterThanOrEqual(320);

    await page.setViewportSize({ width: 900, height: 700 });
    await expect(page.getByRole("complementary", { name: "Layers" })).toBeHidden();
    await expect(page.getByRole("complementary", { name: "Properties" })).toBeHidden();
    expect((await measure(page.getByRole("main"))).width).toBeGreaterThanOrEqual(320);

    await page.keyboard.press("ControlOrMeta+j");
    await expect(page.getByRole("complementary", { name: "Layers" })).toBeVisible();
  });

  test("draws what is typed as it is typed, keeps what a half-typed line had, and says what is wrong and where", async ({ page }) => {
    await write(page);
    expect(await readTextDraws(page)).toMatchObject([
      { id: "back", position: { x: 100, y: 100 }, useBox: true },
      { id: "title", text: "Bank", color: 0xF2C14EFF },
      { id: "balance", position: { x: 100, y: 114 } },
    ]);
    await expect(onTab(page)).toHaveText("Bank");

    const steps = await readSteps(page);

    await line(page, "text: \"Bank\"").click();
    await page.keyboard.press("End");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.type(" of San Andreas");
    await expect.poll(async () => (await readTextDraw(page, "title")).text).toBe("Bank of San Andreas");
    expect(await readSelection(page)).toEqual(["title"]);
    expect(await readSteps(page)).toBe(steps + 1);

    // A color that is half typed is none. The TextDraw keeps the one it had, and stays where it is.
    await line(page, "color: $gold;").click();
    await page.keyboard.press("End");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    await page.keyboard.type("x;");
    await expect(panel(page).getByRole("button", { name: /Line 19.*title.*\$golx/ })).toBeVisible();
    expect(await readTextDraw(page, "title")).toMatchObject({ color: 0xF2C14EFF });
    await expect(page.locator(".cm-fault")).toHaveText("$golx");

    // A brace that is deleted takes nothing off the canvas while it is typed again.
    await line(page, "back {").click();
    await page.keyboard.press("End");
    await page.keyboard.press("Backspace");
    expect(await readTextDraws(page)).toHaveLength(3);
    await page.keyboard.type("{");
    expect(await readTextDraws(page)).toHaveLength(3);

    await panel(page).getByRole("button", { name: /Line 19/ }).click();
    await page.keyboard.type("gold");
    await expect.poll(async () => (await readTextDraw(page, "title")).color).toBe(0xFFD700FF);
  });

  test("has a group that is made on the canvas hold what is grouped and no more where a brace is too many, with all else as it was typed", async ({ page }) => {
    await write(page, "// first\na { text: \"A\"; }\n}\n\n// second\nb { text: \"B\"; }\n\n// apart\nc { text: \"C\"; }\n");
    await page.evaluate("window.__SATD__.document.getState().select(['a', 'b'])");
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("ControlOrMeta+g");

    const text = "}\n\n@group \"Group 1\" {\n  // first\n  a { text: \"A\"; }\n\n  // second\n  b { text: \"B\"; }\n}\n\n// apart\nc { text: \"C\"; }\n";

    await expect.poll(async () => readText(page)).toBe(text);
    expect(await readNest(page)).toEqual(["Group 1/a", "Group 1/b", "c"]);

    // What the text says is what is there: another letter in it takes nothing out of the group.
    await line(page, "// apart").click();
    await page.keyboard.press("End");
    await page.keyboard.type(" from it");
    await expect.poll(async () => readText(page)).toBe(text.replace("// apart", "// apart from it"));
    expect(await readNest(page)).toEqual(["Group 1/a", "Group 1/b", "c"]);
  });

  test("leaves the TextDraws as they are while something they share is typed over, or a brace that was deleted is typed again", async ({ page }) => {
    await write(page, BANK.replace("  origin: 100 100;\n", "  origin: 100 100;\n  color: $gold;\n"));

    const before = await readTextDraws(page);

    expect(before.map(({ color }) => color)).toEqual([0xF2C14EFF, 0xF2C14EFF, 0xF2C14EFF]);

    // The color they all have, with a digit less than any color.
    await line(page, "$gold: ").click();
    await page.keyboard.press("End");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Backspace");
    await expect.poll(() => readText(page)).toContain("$gold: #F2C14;");
    expect(await readTextDraws(page)).toEqual(before);
    await page.keyboard.type("F");
    await expect.poll(async () => (await readTextDraws(page)).map(({ color }) => color)).toEqual([0xF2C14FFF, 0xF2C14FFF, 0xF2C14FFF]);
    await page.keyboard.press("ControlOrMeta+z");
    await expect.poll(() => readTextDraws(page)).toEqual(before);

    // A brace, long enough after it was deleted for the TextDraw to be gone. It comes back locked as it was, with all it had.
    await page.evaluate("window.__SATD__.document.getState().setLocked(['title'], true)");
    await line(page, "title {").click();
    await page.keyboard.press("End");
    await page.keyboard.press("Backspace");
    await expect.poll(async () => (await readTextDraws(page)).length).toBe(2);
    await page.keyboard.type("{");
    await expect.poll(() => readTextDraws(page)).toEqual(before);
    expect(await page.evaluate("[...window.__SATD__.document.getState().locked]")).toEqual(["title"]);
    await expect(panel(page).getByRole("button", { name: "No problems" })).toBeVisible();
  });

  test("keeps the line that is typed in view as the problems open over it, and takes back the first thing that was typed", async ({ page }) => {
    const source = `@name "Long";\n\n${Array.from({ length: 60 }, (_, index) => `t${index} { shadow: 1; }\n`).join("")}`;
    const caret = page.locator("[data-slot=sheet-field] .cm-cursor-primary");

    await openFile(page, { name: "long.tds", mimeType: "text/plain", buffer: Buffer.from(source) });
    await expect(line(page, "t0 {")).toBeVisible();
    expect(await readSteps(page)).toBe(0);

    // A brace that is deleted is not a step yet, and is what the undo is for.
    await line(page, "t3 {").click();
    await page.keyboard.press("Home");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Delete");
    await page.keyboard.press("ControlOrMeta+z");
    await expect.poll(() => readText(page)).toBe(source);
    expect(await readTextDraws(page)).toHaveLength(60);

    const { x, y, height } = (await page.locator("[data-slot=sheet-field]").boundingBox())!;

    await page.mouse.click(x + 120, y + height - 14);
    await page.keyboard.press("End");
    await page.keyboard.type(" foo");
    await expect(panel(page).getByRole("button", { name: "1 problem" })).toBeVisible();
    await expect.poll(async () => {
      const [mark, field] = [await caret.boundingBox(), await page.locator("[data-slot=sheet-field]").boundingBox()];

      return mark !== null && field !== null && field.height < height && mark.y + mark.height <= field.y + field.height;
    }).toBe(true);
  });

  test("is written where it belongs by what is done on the canvas, and undone with it from either side", async ({ page }) => {
    await write(page);
    await page.keyboard.press("Escape");
    await groupRow(page, "panel").locator("[data-row-action=fold]").click();
    await layer(page, "title").click();
    await expect(line(page, "title {")).toHaveClass(/cm-picked/);

    const { position: from } = await readTextDraw(page, "title");

    await dragCanvas(page, { x: from.x + 6, y: from.y + 8 }, { x: from.x + 46, y: from.y + 48 });

    const { position } = await readTextDraw(page, "title");

    expect(position.x).toBeGreaterThan(from.x + 20);

    const moved = BANK.replace("color: $gold;", `color: $gold;\n    position: ${Math.round((position.x - 100) * 100) / 100} ${Math.round((position.y - 100) * 100) / 100};`);

    // Nothing but the line the drag is of is another.
    await expect.poll(() => readText(page)).toBe(moved);
    await page.keyboard.press("ControlOrMeta+z");
    await expect.poll(() => readText(page)).toBe(BANK);
    expect((await readTextDraw(page, "title")).position).toEqual(from);

    // The same, with the focus in the text.
    await page.keyboard.press("ControlOrMeta+Shift+z");
    await expect.poll(() => readText(page)).toBe(moved);
    await line(page, "origin").click();
    await page.keyboard.press("ControlOrMeta+z");
    await expect.poll(() => readText(page)).toBe(BANK);
    await expect(codeField(page, TEXT_FIELD)).toBeFocused();

    // A property, a new name, a copy and what is deleted.
    await layer(page, "balance").click();
    await property(page, "Text").fill("Money");
    await expect(line(page, "text: \"Money\"")).toHaveText("  balance { text: \"Money\"; position: 0 $row; }");
    await property(page, "Name").fill("money");
    await property(page, "Name").press("Enter");
    await expect(line(page, "text: \"Money\"")).toHaveText("  money { text: \"Money\"; position: 0 $row; }");
    await layer(page, "money").click();
    await page.keyboard.press("ControlOrMeta+d");
    await expect(line(page, "money2 {")).toBeVisible();
    await page.keyboard.press("Delete");
    await expect(line(page, "money2 {")).toHaveCount(0);
    expect(await readText(page)).toContain("$row: 14;   // from one line to the next");
    expect(await readText(page)).toContain("/* What the player has. */");
  });

  test("selects the TextDraw the caret is in, and shows the rule of what is selected without taking the focus", async ({ page }) => {
    const rules = Array.from({ length: 60 }, (_, index) => `t${index} {\n  text: "T${index}";\n  position: 10 ${index * 7};\n}\n`).join("\n");

    await write(page, `@name "Long";\n\n${rules}`);
    await page.keyboard.press("ControlOrMeta+Home");
    await line(page, "text: \"T0\"").click();
    expect(await readSelection(page)).toEqual(["t0"]);
    await expect(layer(page, "t0")).toHaveAttribute("aria-selected", "true");

    await layer(page, "t0").hover();
    await page.mouse.wheel(0, -4000);
    await layer(page, "t55").click();
    await expect(line(page, "text: \"T55\"")).toBeInViewport();
    await expect(page.locator(".cm-picked")).toHaveText(["t55 {", "  text: \"T55\";", "  position: 10 385;", "}"]);
    await expect(codeField(page, TEXT_FIELD)).not.toBeFocused();
  });

  test("lists what a property and its value can be, and opens the picker of colors beside a color", async ({ page }) => {
    await write(page);
    await line(page, "text: \"Bank\"").click();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("al");

    const list = page.getByRole("listbox", { name: "Completions" });

    await expect(list.getByRole("option").first()).toContainText("alignment");
    // A key that is pressed right as the list opens was meant for the text, and is taken for one.
    await page.waitForTimeout(150);
    await page.keyboard.press("Enter");
    await expect(list.getByRole("option")).toHaveText(["left", "center", "right"]);
    await page.keyboard.type("ce");
    await expect(list.getByRole("option")).toHaveText(["center"]);
    await page.waitForTimeout(150);
    await page.keyboard.press("Enter");
    await expect(line(page, "alignment")).toHaveText("    alignment: center;");
    await expect.poll(async () => (await readTextDraw(page, "title")).alignment).toBe(2);

    const steps = await readSteps(page);

    await line(page, "$gold: ").getByRole("button", { name: "Pick this color" }).click();
    await page.getByRole("button", { name: /^White/ }).click();
    await expect(line(page, "$gold: ")).toHaveText("$gold: #FFFFFF;");
    expect((await readTextDraw(page, "title")).color).toBe(0xFFFFFFFF);
    expect(await readSteps(page)).toBe(steps + 1);
    await page.keyboard.press("Escape");
    await expect(codeField(page, TEXT_FIELD)).toBeFocused();

    // What a word means shows as the pointer rests on it.
    await line(page, "use-box").locator("span", { hasText: "use-box" }).hover();
    await expect(page.getByRole("tooltip").or(page.locator(".cm-tooltip-hover"))).toContainText("use-box");
  });

  test("is part of the project, in the browser and in its file, and is what a file of text makes a project of", async ({ page }, testInfo) => {
    const [text, project] = [testInfo.outputPath("Bank HUD.tds"), testInfo.outputPath("bank.satd.json")];
    const unnamed = BANK.replace("@name \"Bank\";\n", "");

    await writeFile(text, unnamed.replaceAll("\n", "\r\n"));

    await openFile(page, text);
    await expect(onTab(page)).toHaveText("Bank HUD");
    await expect(line(page, "title {")).toBeVisible();
    expect(await readText(page)).toBe(unnamed);

    // Reloading, and going by the file of the project, both give back the text as it was typed.
    await line(page, "origin").click();
    await page.keyboard.press("End");
    await page.keyboard.type(" // moved by the script");
    await expect(saveStatus(page)).toHaveText("Saved");

    const typed = await readText(page);

    expect(typed).toContain("origin: 100 100; // moved by the script");
    await page.reload();
    await expect(line(page, "// moved by the script")).toBeVisible();
    expect(await readText(page)).toBe(typed);

    const [download] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("ControlOrMeta+s")]);

    await download.saveAs(project);
    await beginProject(page);
    await expect(line(page, "// moved by the script")).toHaveCount(0);

    await openFile(page, project);
    await expect(line(page, "// moved by the script")).toBeVisible();
    expect(await readText(page)).toBe(typed);
  });

  test("is copied whole, saved as a file, and opened from one that is dropped on the window", async ({ page }, testInfo) => {
    const path = testInfo.outputPath("menu.tds");

    // With the panel closed the document is printed.
    await setTextDraws(page, [{ name: "title", text: "Menu" }]);
    await renameDocument(page, "Menu");

    const [download] = await Promise.all([page.waitForEvent("download"), pickFromMenu(page, /^Save as text/, "Export")]);

    expect(download.suggestedFilename()).toBe("Menu.tds");
    await download.saveAs(path);

    const saved = await readFile(path, "utf8");

    expect(saved).toContain("title {\n  text: \"Menu\";");

    await dropFolder(page, path);
    await expect(line(page, "title {")).toBeVisible();
    expect(await readText(page)).toBe(saved);

    // A file that is dropped on the text itself goes where any other goes, and is not typed in it.
    const script = testInfo.outputPath("hud.pwn");
    const { x, y } = (await codeField(page, TEXT_FIELD).boundingBox())!;

    await writeFile(script, "gLogo = TextDrawCreate(20.0, 420.0, \"my server\");\n");
    await dropFolder(page, script, { x: x + 60, y: y + 20 });
    await expect(page.getByRole("dialog", { name: "Import from Pawn" })).toBeVisible();
    await expect(page.getByRole("list", { name: "TextDraws that were found" }).getByRole("button")).toHaveCount(1);
    await page.keyboard.press("Escape");
    expect(await readText(page)).toBe(saved);

    await panel(page).getByRole("button", { name: "Copy as text" }).click();
    await expect(toast(page, "Copied the document as text")).toBeVisible();
    expect(await page.evaluate("navigator.clipboard.readText()")).toBe(saved);
  });

  test("copies a guide an AI chat writes screens by, with the text of the screen, and shows what the chat answers once it is pasted", async ({ page }) => {
    const copies = panel(page).getByRole("button", { name: "Copy guide for AI chats" });
    const read = async (): Promise<string> => page.evaluate<string>("navigator.clipboard.readText()");

    await openText(page);
    await copies.click();
    await expect(toast(page, "Copied the guide. Paste it into an AI chat, and say what you want.")).toBeVisible();

    const guide = await read();
    const [, answer = ""] = /```text\n(@name "Weapon shop";[\s\S]*?)```/.exec(guide) ?? [];

    expect(guide).toContain("## When you answer");
    expect(guide).not.toContain("## The screen as it is now");

    // The answer is copied whole, with what the chat says around the screen, and pasted under the name the empty document has.
    await page.evaluate(`navigator.clipboard.writeText(${JSON.stringify(`Here is your shop.\n\n\`\`\`text\n${answer}\`\`\`\n\nWhat should it sell?`)})`);
    await codeField(page, TEXT_FIELD).click();
    await page.keyboard.press("ControlOrMeta+End");
    await page.keyboard.press("ControlOrMeta+v");
    await expect(page.getByRole("status").filter({ hasText: "TextDraws" })).toHaveText(/^10 TextDraws/);
    await expect(page.getByRole("region", { name: "Problems" }).getByRole("status")).toHaveText("No problems");

    await copies.click();
    await expect(toast(page, "Copied the guide with the text of this screen. Paste it into an AI chat, and say what you want.")).toBeVisible();
    expect(await read()).toContain(`## The screen as it is now\n\nThis is the whole text of the screen the person is working on. Change it as they ask, and answer with all of it.\n\n\`\`\`text\n${answer.trimEnd()}`);
  });

  test("refuses a file that is no text of TextDraws, and leaves the project as it is", async ({ page }) => {
    await setTextDraws(page, [{ name: "title" }]);

    await openFile(page, { name: "photo.tds", mimeType: "text/plain", buffer: Buffer.from("%PNG!!") });
    await expect(toast(page, "photo.tds was not opened. There is no TextDraw in it that can be read.")).toBeVisible();

    // A picture, whose bytes have a brace or two among them.
    await openFile(page, { name: "scan.tds", mimeType: "text/plain", buffer: Buffer.from("PNG\0a { }") });
    await expect(toast(page, "scan.tds was not opened. It holds no text.")).toBeVisible();
    expect(await readTextDraws(page)).toHaveLength(1);
    await expect(panel(page)).toBeHidden();
  });

  test("opens a long message of a chat, which is a file of any text, as the screen that is in it", async ({ page }) => {
    await openFile(page, { name: "message.txt", mimeType: "text/plain", buffer: Buffer.from("Here is your bank:\n\n```\n@name \"Bank\";\n\ntitle { text: \"Bank\"; }\n```\n\nWhat colors do you want?\n") });

    await expect(onTab(page)).toHaveText("Bank");
    await expect(line(page, "title {")).toHaveText("title { text: \"Bank\"; }");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await readTextDraws(page)).toHaveLength(1);

    await openFile(page, { name: "script.txt", mimeType: "text/plain", buffer: Buffer.from("new Text:a;\na = TextDrawCreate(1.0, 2.0, \"hi\");") });
    await expect(page.getByRole("dialog", { name: "Import from Pawn" })).toContainText("script.txt");
  });

  test("starts at the first line of a file that is opened, wherever the text before was scrolled to, and is where it was in that one again", async ({ page }) => {
    const write = (name: string): Buffer => Buffer.from(Array.from({ length: 60 }, (_, index) => `${name}_${index} {\n  text: "${name} ${index}";\n}\n`).join("\n"));
    const scroller = panel(page).locator(".cm-scroller");
    const readTop = async (): Promise<number> => scroller.evaluate(element => element.scrollTop);

    await openFile(page, { name: "first.tds", mimeType: "text/plain", buffer: write("first") });
    await expect(onTab(page)).toHaveText("first");
    await panel(page).getByRole("textbox", { name: TEXT_FIELD }).click();
    await page.keyboard.press("ControlOrMeta+End");
    await expect(line(page, "first_59 {")).toBeInViewport();

    const rested = await readTop();

    await openFile(page, { name: "second.tds", mimeType: "text/plain", buffer: write("second") });
    await expect(onTab(page)).toHaveText("second");
    await expect(line(page, "second_0 {")).toBeInViewport();
    expect(await readTop()).toBe(0);

    await tab(page, "first").click();
    await expect(line(page, "first_59 {")).toBeInViewport();
    expect(Math.abs(await readTop() - rested)).toBeLessThan(2);
  });

  test("has the accents of a file an older editor saved, which are not written as they are today", async ({ page }) => {
    await openFile(page, { name: "menu.tds", mimeType: "text/plain", buffer: Buffer.from("// D\u00E9j\u00E0 vu\ntitle { text: \"Ni\u00F1o\"; }\n", "latin1") });
    await expect(line(page, "title {")).toHaveText("title { text: \"Ni\u00F1o\"; }");
    expect(await readTextDraw(page, "title")).toMatchObject({ text: "Ni\u00F1o" });
  });
});
