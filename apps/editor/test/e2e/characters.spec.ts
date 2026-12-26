import type { Page } from "@playwright/test";

import { Buffer } from "node:buffer";

import { expect, test } from "@playwright/test";

import { codeField, openText, readCode, readText, TEXT_FIELD } from "./helpers/code.helper.ts";
import { addTextDraw, property, readTextDraws, setTextDraws } from "./helpers/document.helper.ts";
import { beOnSystem, compose, paste, pressKey, typeAs } from "./helpers/keyboard.helper.ts";
import { activeRow, command, menuField, openMenu } from "./helpers/menu.helper.ts";
import { openEditor, openSettings, pickFromDocumentMenu, renameDocument, withoutFilePickers } from "./helpers/project.helper.ts";



/**
 * @description
 * The keys of a French Mac that need Option, and the space that is typed while it is still held
 */
const MAC = { "{": ["Digit5", "alt"], "}": ["Minus", "alt"], "\u00A0": ["Space", "alt"], "~": ["KeyN", "alt"], "|": ["KeyL", "alt"] } as const;

/**
 * @description
 * The keys of a German and of a Polish keyboard that need AltGr
 */
const ALTGR = {
  "{": ["Digit7", "altGr"],
  "[": ["Digit8", "altGr"],
  "]": ["Digit9", "altGr"],
  "}": ["Digit0", "altGr"],
  "\\": ["Minus", "altGr"],
  "@": ["KeyQ", "altGr"],
  "#": ["KeyH", "altGr"],
  "|": ["IntlBackslash", "altGr"],
  "~": ["BracketRight", "altGr"],
  "\u0144": ["KeyN", "altGr"],
  "\u0142": ["KeyL", "altGr"],
  "\u0119": ["KeyE", "altGr"],
  "\u00F3": ["KeyO", "altGr"],
} as const;

/**
 * @description
 * Read the text of the first TextDraw
 *
 * @param page - The page the editor is on
 * @returns The text
 */
async function readFirst(page: Page): Promise<string | undefined> {
  return (await readTextDraws(page))[0]?.text;
}

/**
 * @description
 * Open the panel of the text or close it, with its button: the shortcut is another one on a Mac
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once the button was clicked
 */
async function togglePanel(page: Page): Promise<void> {
  await page.getByRole("banner").getByRole("button", { name: "Toggle text panel" }).click();
}

/**
 * @description
 * Open the panel of the text, empty the text of the document, and put the caret in it
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once it is empty
 */
async function startText(page: Page): Promise<void> {
  await togglePanel(page);
  await expect(codeField(page, TEXT_FIELD)).toContainText("@name");
  await codeField(page, TEXT_FIELD).fill("");
  await expect.poll(() => readText(page)).toBe("");
}

test.describe("what a keyboard types", () => {
  test.describe("on a Mac", () => {
    test.beforeEach(async ({ page }) => {
      await beOnSystem(page, "mac");
      await openEditor(page);
    });

    test("is a rule of the text with Option held for its braces and for the spaces beside them", async ({ page }) => {
      await startText(page);
      await typeAs(page, "hud\u00A0{\u00A0text:\u00A0\"Hello\u00A0you\"", MAC);

      await expect.poll(() => readText(page)).toBe("hud { text: \"Hello you\"}");
      expect(await readTextDraws(page)).toMatchObject([{ name: "hud", text: "Hello you" }]);
      await expect(page.locator(".cm-fault")).toHaveCount(0);
    });

    test("is the words of a comment with the quotes and the dashes they have, and a minus in front of a number", async ({ page }) => {
      const words = { "\u2019": ["BracketRight", "alt"], "\u2014": ["Minus", "alt"], "\u2212": ["Minus", "alt"], "\u00A0": ["Space", "alt"] } as const;

      await startText(page);
      await typeAs(page, "// It\u2019s\u00A0on \u2014 now", words);
      await page.keyboard.press("Enter");
      await typeAs(page, "a { position: \u201410 \u22125", words);

      await expect.poll(() => readText(page)).toBe("// It\u2019s on \u2014 now\na { position: -10 -5}");
      expect(await readTextDraws(page)).toMatchObject([{ position: { x: -10, y: -5 } }]);
    });

    test("is a space in every field with Option held", async ({ page }) => {
      await addTextDraw(page, "Text");
      await property(page, "Text").focus();
      await property(page, "Text").selectText();
      await typeAs(page, "~r~Los\u00A0Santos", MAC);

      expect(await readFirst(page)).toBe("~r~Los Santos");
      await expect(property(page, "Text")).toHaveValue("~r~Los Santos");
    });

    test("is a letter with its accent, once, for a dead key", async ({ page }) => {
      await addTextDraw(page, "Text");
      await property(page, "Text").focus();
      await property(page, "Text").selectText();
      await page.keyboard.type("Caf");
      await compose(page, ["\u00B4"], "\u00E9");
      await page.keyboard.type(" ");
      await compose(page, ["`"], "\u00E0");

      await expect(property(page, "Text")).toHaveValue("Caf\u00E9 \u00E0");
      expect(await readFirst(page)).toBe("Caf\u00E9 \u00E0");

      await page.keyboard.press("Escape");
      await startText(page);
      await page.keyboard.type("a { text: \"Caf");
      await compose(page, ["\u00B4"], "\u00E9");

      await expect.poll(() => readFirst(page)).toBe("Caf\u00E9");
    });
  });

  test.describe("on Windows", () => {
    test.beforeEach(async ({ page }) => {
      await beOnSystem(page, "windows");
      await openEditor(page);
    });

    test("is each sign and letter that needs AltGr, in the text of the document and in a field, and runs nothing", async ({ page }) => {
      const typed = "{}[]@#\\|~~\u0144\u0142\u0119\u00F3";

      await addTextDraw(page, "Text");
      await property(page, "Text").focus();
      await property(page, "Text").selectText();
      await typeAs(page, typed, ALTGR);

      await expect(property(page, "Text")).toHaveValue(typed);
      expect(await readTextDraws(page)).toHaveLength(1);

      await page.keyboard.press("Escape");
      await startText(page);
      await typeAs(page, "a {text: \"[]@#|~~\u0144\u0142\u0119\u00F3", ALTGR);

      await expect.poll(() => readText(page)).toBe("a {text: \"[]@#|~~\u0144\u0142\u0119\u00F3\"}");
      expect(await readFirst(page)).toBe("[]@#|~~\u0144\u0142\u0119\u00F3");
    });

    test("is the brackets of a text among several blocks, and folds none of them", async ({ page }) => {
      await startText(page);
      await codeField(page, TEXT_FIELD).fill("a {\n  text: \"\";\n}\nb {\n  shadow: 1;\n}");
      await expect.poll(() => readTextDraws(page)).toHaveLength(2);
      await page.keyboard.press("ControlOrMeta+Home");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("End");
      await page.keyboard.press("ArrowLeft");
      await page.keyboard.press("ArrowLeft");
      await typeAs(page, "[1]", ALTGR);

      await expect.poll(() => readFirst(page)).toBe("[1]");
      await expect(page.locator(".cm-foldPlaceholder")).toHaveCount(0);
    });

    test("starts no new project for a letter of Polish on the canvas, which Control, Alt and N do", async ({ page }) => {
      await addTextDraw(page, "Text");
      await page.keyboard.press("Escape");
      await pressKey(page, "\u0144", "KeyN", "altGr");

      expect(await readTextDraws(page)).toHaveLength(1);

      await pressKey(page, "n", "KeyN", "altGr");

      await expect.poll(async () => readTextDraws(page)).toHaveLength(0);
    });
  });

  test.describe("on Linux", () => {
    test.beforeEach(async ({ page }) => {
      await beOnSystem(page, "linux");
      await openEditor(page);
    });

    test("is a space with AltGr held, on a French layout too, wherever it is typed", async ({ page }) => {
      const spaces = { "\u00A0": ["Space", "none"], "\u202F": ["Space", "none"] } as const;

      await startText(page);
      await typeAs(page, "hud\u202F{ position:\u00A010\u202F20", spaces);

      await expect.poll(() => readText(page)).toBe("hud { position: 10 20}");
      expect(await readTextDraws(page)).toMatchObject([{ name: "hud", position: { x: 10, y: 20 } }]);
    });

    test("is what is meant by the full width signs and spaces an input method composes", async ({ page }) => {
      await startText(page);
      await page.keyboard.type("hud {");
      await compose(page, ["\u3000", "\uFF50"], "position\uFF1A\u3000\uFF11\uFF10 \uFF12\uFF10");

      await expect.poll(() => readText(page)).toBe("hud {position: 10 20}");

      await page.keyboard.press("Escape");
      await togglePanel(page);
      await page.keyboard.press("ControlOrMeta+a");
      await property(page, "Text").focus();
      await property(page, "Text").selectText();
      await compose(page, ["\uFF28", "\uFF28\uFF35"], "\uFF28\uFF35\uFF24");

      await expect(property(page, "Text")).toHaveValue("HUD");
      expect(await readFirst(page)).toBe("HUD");
    });
  });
});

test.describe("what is pasted", () => {
  test.beforeEach(async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await withoutFilePickers(page);
    await openEditor(page);
  });

  test("is the text of a document as it was before a chat changed it", async ({ page }) => {
    await startText(page);
    await paste(page, "\uFEFFtitle\u00A0{\r\n\u00A0\u00A0text:\u00A0\u201CIt\u2019s\u00A0on\u2026\u201D;\r\n\u00A0\u00A0position\uFF1A \u221210 20;\u200B\r\n}");

    await expect.poll(() => readText(page)).toBe("title {\n  text: \"It's on...\";\n  position: -10 20;\n}");
    expect(await readTextDraws(page)).toMatchObject([{ name: "title", text: "It's on...", position: { x: -10, y: 20 } }]);
    await expect(page.locator(".cm-fault")).toHaveCount(0);
  });

  test("is what is meant in the text and the name of a TextDraw, in a number, in a color and in a search", async ({ page }) => {
    await addTextDraw(page, "Text");
    await property(page, "Text").focus();
    await property(page, "Text").selectText();
    await paste(page, "\u201CWel\u00ADcome\u201D\u00A0\u2014\ttwo\u2028lines\u200B");

    expect(await readFirst(page)).toBe("\"Welcome\" -- two~n~lines");

    await property(page, "Name").focus();
    await paste(page, "\uFEFFgHud\u200B\r\n");
    await page.keyboard.press("Enter");

    await expect(property(page, "Name")).toHaveValue("gHud");

    await property(page, "Position X").focus();
    await paste(page, "\u221212,5\u00A0");
    await page.keyboard.press("Enter");

    await property(page, "Color").focus();
    await paste(page, "\u00A0\uFF03FF8000");
    await page.keyboard.press("Enter");

    expect(await readTextDraws(page)).toMatchObject([{ name: "gHud", position: { x: -12.5 }, color: 0xFF8000FF }]);

    const dialog = await openSettings(page, "Shortcuts");

    await dialog.getByRole("textbox", { name: "Search commands" }).focus();
    await paste(page, "new\u00A0project\u200B");

    await expect(dialog.getByRole("textbox", { name: "Search commands" })).toHaveValue("new project");
    await expect(dialog.getByText("New project", { exact: true })).toBeVisible();
  });

  test("is taken back with one undo of the field, with nothing else in between", async ({ page }) => {
    await addTextDraw(page, "Text");
    await property(page, "Text").focus();
    await property(page, "Text").selectText();
    await page.keyboard.type("one");
    await paste(page, "\u00A0two\u2026");

    await expect(property(page, "Text")).toHaveValue("one two...");

    await page.keyboard.press("ControlOrMeta+z");

    await expect(property(page, "Text")).toHaveValue("one");
    expect(await readFirst(page)).toBe("one");
  });

  test("is a name of a project with its quotes, its dashes and its letters, and plain spaces", async ({ page }) => {
    await page.getByRole("button", { name: /^Document/ }).click();
    await page.getByRole("menuitem", { name: /^Rename/ }).click();
    await paste(page, "\u201CE\u0301cran\u201D\u00A0\u2014 v2\u200B");
    await page.keyboard.press("Enter");

    await expect(page.getByRole("button", { name: "Document \u201C\u00C9cran\u201D \u2014 v2" })).toBeVisible();

    // It is the same name where it is given in the command menu, which takes a straight quote for a curly one everywhere else.
    await command(page, "rename the project", /^Rename the project/);
    await expect(menuField(page)).toHaveAccessibleName("Rename the project");
    await paste(page, "L\u2019\u00E9cran\u00A0\u2013 v3\u200B");
    await page.keyboard.press("Enter");

    await expect(page.getByRole("button", { name: "Document L\u2019\u00E9cran \u2013 v3" })).toBeVisible();

    await pickFromDocumentMenu(page, /^New project/);
    await openMenu(page);
    await paste(page, "l\u2019\u00E9cran");
    await expect(activeRow(page)).toHaveAccessibleName(/^L\u2019\u00E9cran \u2013 v3/);
  });

  test("is TextDraws that were copied through a chat", async ({ page }) => {
    await setTextDraws(page, [{ name: "a", text: "Say \"hi\"" }]);
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("ControlOrMeta+c");
    await expect.poll(async () => page.evaluate<string>("navigator.clipboard.readText()")).toContain("textdraws");

    const text = await page.evaluate<string>("navigator.clipboard.readText()");

    await paste(page, text.replace(/^ +/gm, spaces => "\u00A0".repeat(spaces.length)));

    await expect.poll(async () => (await readTextDraws(page)).map(textdraw => textdraw.text)).toEqual(["Say \"hi\"", "Say \"hi\""]);
  });

  test("is a script that was copied from a page, and one with the bytes of the game's letters is left as it is", async ({ page }) => {
    await pickFromDocumentMenu(page, /^Import from Pawn/);
    await expect(codeField(page)).toBeFocused();
    await paste(page, "a\u00A0= TextDrawCreate(1.0,\u00A02.0, \u201CIt\u2019s\u00A0on\u201D);");

    await expect.poll(() => readCode(page)).toBe("a = TextDrawCreate(1.0, 2.0, \"It's on\");");

    await page.keyboard.press("ControlOrMeta+a");
    // In a file of Windows these are the bytes 146 and 160, which the game has the letters \u00D9 and \u00EB at.
    await paste(page, "a = TextDrawCreate(1.0, 2.0, \"\u2019\u00A0\");");
    await page.getByRole("button", { name: "Add to the document" }).click();

    await expect.poll(() => readFirst(page)).toBe("\u00D9\u00EB");
  });
});

test.describe("what a file holds", () => {
  test.beforeEach(async ({ page }) => {
    await withoutFilePickers(page);
    await openEditor(page);
  });

  test("is the text it was written as, for one that PowerShell saved and that a Mac named", async ({ page }) => {
    await page.getByRole("button", { name: /^Document/ }).click();

    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByRole("menuitem", { name: /^Open file/ }).click()]);

    await chooser.setFiles({ name: "E\u0301cran.tds", mimeType: "text/plain", buffer: Buffer.from("\uFEFFtitle {\r\n  text: \"\u00C9t\u00E9\";\r\n}\r\n", "utf16le") });

    await expect.poll(async () => readTextDraws(page)).toMatchObject([{ name: "title", text: "\u00C9t\u00E9" }]);
    await expect(page.getByRole("button", { name: "Document \u00C9cran" })).toBeVisible();
    expect(await readText(page)).toBe("title {\n  text: \"\u00C9t\u00E9\";\n}\n");
  });

  test("is a script, for one that Notepad saved as UTF-16", async ({ page }) => {
    await page.keyboard.press("ControlOrMeta+i");

    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByRole("button", { name: "Open file…" }).click()]);

    await chooser.setFiles({ name: "hud.pwn", mimeType: "text/plain", buffer: Buffer.from("\uFEFFa = TextDrawCreate(1.0, 2.0, \"Hello\");\r\n", "utf16le") });

    await expect(page.getByRole("list", { name: "TextDraws that were found" }).getByRole("button")).toHaveText([/^a/]);
  });
});

test.describe("what the game does not have", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
  });

  test("is among the issues, with what to type in its place, and gone once that is typed", async ({ page }) => {
    await addTextDraw(page, "Text");
    await property(page, "Text").fill("Da\u0161 \u2192");
    await page.getByRole("tab", { name: "Issues" }).click();

    const issue = page.getByRole("list", { name: "Issues" }).getByRole("button");

    await expect(issue).toContainText("The game has no \u0161 and \u2192, which are left out. The nearest it has are s and ~>~.");
    await expect(issue).toHaveAttribute("data-severity", "warning");

    await property(page, "Text").fill("Das ~>~");

    await expect(page.getByText("The game takes the document as it is.")).toBeVisible();
  });

  test("is told where it stands in the text, with what to do about it", async ({ page }) => {
    await renameDocument(page, "Bank");
    await openText(page);
    await codeField(page, TEXT_FIELD).fill("a { }\n\u041F\u0440\u0438\u0432\u0435\u0442");
    await page.keyboard.press("Enter");

    await expect(page.getByRole("region", { name: "Problems" }).getByRole("button", { name: /skipped/ })).toContainText("\u041F\u0440\u0438\u0432\u0435\u0442 was skipped. Only a text between double quotes can have it.");
  });
});
