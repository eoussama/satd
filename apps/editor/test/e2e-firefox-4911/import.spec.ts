import type { Page } from "@playwright/test";

import { Buffer } from "node:buffer";
import { readFile, writeFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";
import { EAlignment, EFont, EScope } from "@satd/model";

import { codeField, openPawn, readCode, readPawn, SCRIPT_FIELD } from "./helpers/code.helper.ts";
import { layer, property, readSelection, readSteps, readTextDraws, setTextDraws } from "./helpers/document.helper.ts";
import { dropFolder } from "./helpers/game.helper.ts";
import { openEditor, pickFromMenu, toast } from "./helpers/project.helper.ts";



const SCRIPT = `#define HUD_X 480.0

new Text:gLogo;
new PlayerText:hud[MAX_PLAYERS][2];

public OnGameModeInit()
{
    gLogo = TextDrawCreate(20.0, 420.0, "my server"); // the name
    TextDrawFont(gLogo, 3);
    TextDrawAlignment(gLogo, 0);
}

CreateHud(playerid)
{
    hud[playerid][0] = CreatePlayerTextDraw(playerid, HUD_X, 330.0, "ld_beat:chit");
    PlayerTextDrawFont(playerid, hud[playerid][0], 4);
    PlayerTextDrawTextSize(playerid, hud[playerid][0], 24.0, 24.0);
    hud[playerid][1] = CreatePlayerTextDraw(playerid, GetHudX(playerid), 345.0, "128");
}
`;

/**
 * @description
 * TextDraws of each kind, with numbers no tool would write as they are and letters no script holds as they are
 */
const VALUES = [
  { name: "Speed", text: "~r~128 \"km/h\" \\ ñÉ", scope: EScope.PLAYER, position: { x: 320.1, y: -12.345 }, letterSize: { x: 0.29, y: 1.7999 }, alignment: EAlignment.CENTER, textSize: { x: 0, y: 200.7 }, useBox: true, boxColor: 0x80, outline: -1 },
  { name: "Needle", text: "ld_beat:chit", font: EFont.SPRITE, position: { x: 100, y: 100 }, textSize: { x: -24.6, y: 24.3 }, color: 0xFFFFFF7F, selectable: true },
  { name: "Car", text: "_", font: EFont.PREVIEW, textSize: { x: 48.2, y: 48.4 }, preview: { model: 411, rotation: { x: -10.1, y: 0, z: 30.3 }, zoom: 0.87, vehicleColors: [3, -1] as [number, number] } },
];

/**
 * @description
 * Bring what was read into the document, and wait for the dialog to be gone
 *
 * @param page - The page the editor is on
 * @param name - What the button says
 * @returns A promise that settles once it was clicked and the dialog is gone
 */
async function bringIn(page: Page, name: "Add to the document" | "Replace the document"): Promise<void> {
  await page.getByRole("button", { name }).click();
  await expect(page.getByRole("dialog", { name: "Import from Pawn" })).toHaveCount(0);
}

test.describe("the import from Pawn", () => {
  test.beforeEach(async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openEditor(page);
  });

  test("shows what pasted code creates before anything changes, and adds it as one step, selected", async ({ page }) => {
    await setTextDraws(page, [{ name: "gLogo" }]);
    await page.evaluate(`navigator.clipboard.writeText(${JSON.stringify(SCRIPT)})`);
    await pickFromMenu(page, /^Import from Pawn/);
    await expect(codeField(page)).toBeFocused();
    await page.keyboard.press("ControlOrMeta+v");

    const found = page.getByRole("list", { name: "TextDraws that were found" });

    await expect(found.getByRole("button")).toHaveText([/^gLogo.*Line 8$/, /^hud_0hud\[playerid\]\[0\].*Line 15$/, /^hud_1hud\[playerid\]\[1\].*Line 18$/]);
    await expect(page.getByRole("list", { name: "Could not be read" }).getByRole("button")).toHaveText([/hud_1Line 18.*GetHudX\(playerid\)/]);
    await expect(page.getByRole("list", { name: "Guessed" }).getByRole("button")).toHaveText([/gLogoLine 10.*alignment is 0/]);
    await expect(page.getByText("1 has a name the document has already, and gets another when added.")).toBeVisible();
    await expect(codeField(page).locator(".text-code-comment")).toHaveText("// the name");
    expect(await readTextDraws(page)).toHaveLength(1);

    const steps = await readSteps(page);

    await bringIn(page, "Add to the document");
    await expect(toast(page, "Imported 3 TextDraws")).toBeVisible();

    const textdraws = await readTextDraws(page);

    expect(textdraws.map(textdraw => textdraw.name)).toEqual(["gLogo", "gLogo2", "hud_0", "hud_1"]);
    expect(textdraws[2]).toMatchObject({ scope: EScope.PLAYER, font: EFont.SPRITE, position: { x: 480, y: 330 }, textSize: { x: 24, y: 24 } });
    expect(await readSelection(page)).toEqual(["gLogo2", "hud_0", "hud_1"]);
    expect(await readSteps(page)).toBe(steps + 1);

    await page.keyboard.press("ControlOrMeta+z");
    await expect(page.getByRole("status")).toHaveText("1 TextDraw");
  });

  test("says nothing of what only shows TextDraws, and tells in the issues what the script computes until it is changed here", async ({ page }) => {
    await page.keyboard.press("ControlOrMeta+i");
    await codeField(page).click();
    await page.evaluate(`navigator.clipboard.writeText(${JSON.stringify(`${SCRIPT}ShowHud(playerid)\n{\n    for (new i; i < 2; i++) PlayerTextDrawShow(playerid, hud[playerid][i]);\n    TextDrawShowForPlayer(playerid, gLogo);\n}\n`)})`);
    await page.keyboard.press("ControlOrMeta+v");
    await expect(page.getByRole("list", { name: "Could not be read" }).getByRole("button")).toHaveText([/hud_1Line 18.*GetHudX\(playerid\)/]);
    await bringIn(page, "Add to the document");

    await page.getByRole("tab", { name: /^Issues/ }).click();

    const note = page.getByRole("button", { name: /Computed by its script: position x \(GetHudX\(playerid\)\)/ });

    await expect(note).toBeVisible();
    await expect(page.getByText("No issues")).toBeVisible();
    await note.click();
    await property(page, "Position X").fill("40");
    await page.keyboard.press("Enter");
    await expect(note).toHaveCount(0);
  });

  test("reads a file, in the encoding it was saved in, and puts it in place of the document", async ({ page }, testInfo) => {
    const path = testInfo.outputPath("hud.pwn");

    // The byte 174, which is ñ to the game, as an editor that saves ANSI files writes it.
    await writeFile(path, Buffer.from("Year = TextDrawCreate(1.0, 2.0, \"A\u00AEo\");\r\n", "latin1"));
    await setTextDraws(page, [{ name: "Old" }]);
    await page.keyboard.press("ControlOrMeta+i");

    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByRole("button", { name: "Open file…" }).click()]);

    await chooser.setFiles(path);
    await expect(page.getByText("hud.pwn")).toBeVisible();
    await expect(page.getByRole("list", { name: "TextDraws that were found" }).getByRole("button")).toHaveText([/^Year/]);
    await bringIn(page, "Replace the document");

    expect(await readTextDraws(page)).toMatchObject([{ name: "Year", text: "Año", position: { x: 1, y: 2 } }]);

    await page.keyboard.press("ControlOrMeta+z");
    await expect.poll(async () => (await readTextDraws(page)).map(textdraw => textdraw.name)).toEqual(["Old"]);
  });

  test("shows a script that is dropped on the window, and code that is pasted on the canvas", async ({ page }, testInfo) => {
    const path = testInfo.outputPath("hud.pwn");
    const dialog = page.getByRole("dialog", { name: "Import from Pawn" });

    await writeFile(path, SCRIPT);
    await dropFolder(page, path);
    await expect(dialog.getByText("hud.pwn")).toBeVisible();
    await expect.poll(() => readCode(dialog)).toBe(SCRIPT);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);

    // The code is still there when the dialog opens again.
    await pickFromMenu(page, /^Import from Pawn/);
    await expect.poll(() => readCode(dialog)).toBe(SCRIPT);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("button", { name: "File", exact: true })).toBeFocused();

    await page.evaluate("navigator.clipboard.writeText('Clock = TextDrawCreate(1.0, 2.0, \"12:00\");')");
    await page.mouse.move(8, 8);
    await page.keyboard.press("ControlOrMeta+v");
    await expect(dialog.getByRole("list", { name: "TextDraws that were found" }).getByRole("button")).toHaveText([/^Clock/]);
    expect(await readTextDraws(page)).toEqual([]);
  });

  test("lights the line of what is clicked, and brings it into view", async ({ page }) => {
    await page.keyboard.press("ControlOrMeta+i");
    await codeField(page).fill(`${"// a line\n".repeat(300)}${SCRIPT}`);
    await page.getByRole("list", { name: "TextDraws that were found" }).getByRole("button", { name: /^gLogo/ }).click();

    await expect(page.locator("[data-slot=code-range]").first()).toBeInViewport();
    await expect(page.getByText("gLogo = TextDrawCreate", { exact: false }).last()).toBeInViewport();

    // Escape closes the search in the code first, and the dialog after that.
    await codeField(page).press("ControlOrMeta+f");
    await expect(page.getByRole("textbox", { name: "Find" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("textbox", { name: "Find" })).toHaveCount(0);
    await expect(codeField(page)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("keeps the lists off the buttons in a window as low as a zoomed browser leaves, and scrolls to all of them", async ({ page }) => {
    await page.setViewportSize({ width: 720, height: 450 });
    await page.keyboard.press("ControlOrMeta+i");
    await codeField(page).fill(Array.from({ length: 5 }, (_, index) => `t${index} = TextDrawCreate(X, 1.0, "x");\nTextDrawAlignment(t${index}, 0);\n`).join(""));

    const found = page.getByRole("list", { name: "TextDraws that were found" });
    const guessed = page.getByRole("list", { name: "Guessed" });

    await expect(found.getByRole("button").first()).toBeInViewport();
    await guessed.getByRole("button").first().click();
    await expect(guessed.getByRole("button").first()).toBeInViewport();

    const [list, button] = await Promise.all([page.locator("[data-slot=import-reading]").boundingBox(), page.getByRole("button", { name: "Add to the document" }).boundingBox()]);

    expect((list?.y ?? 0) + (list?.height ?? 0)).toBeLessThanOrEqual(button?.y ?? 0);
    await page.getByRole("button", { name: "Add to the document" }).click();
    await expect(toast(page, "Imported 5 TextDraws")).toBeVisible();
  });

  test("keeps the caret in view at the end of a long script, and takes back what was typed in it alone", async ({ page }) => {
    const field = codeField(page);
    const caret = page.locator("[data-slot=code-field] .cm-cursor-primary");

    await setTextDraws(page, [{ name: "Kept" }]);

    const steps = await readSteps(page);

    await page.keyboard.press("ControlOrMeta+i");
    await field.fill("TextDrawCreate(20.0, 420.0, \"my server\");\n".repeat(100));
    await field.press("ControlOrMeta+End");
    await expect(page.locator("[data-slot=code-field] .cm-lineNumbers").getByText("101", { exact: true })).toBeInViewport();

    await page.keyboard.type(`new Text:${"last".repeat(40)};`);
    await expect(field.locator(".cm-line").last()).toContainText("new Text:last");
    await expect(caret).toBeInViewport();
    expect(await page.locator("[data-slot=code-field] .cm-scroller").evaluate(element => element.scrollTop > 0 && element.scrollLeft > 0)).toBe(true);

    await page.keyboard.press("ControlOrMeta+z");
    await expect(field.locator(".cm-line").last()).toHaveText("");
    expect(await readSteps(page)).toBe(steps);
  });

  for (const server of ["open.mp", "SA-MP"]) {
    test(`gives back every TextDraw field for field from the code that was exported for ${server}`, async ({ page }, testInfo) => {
      const path = testInfo.outputPath("hud.pwn");

      await setTextDraws(page, VALUES);

      const before = await readTextDraws(page);

      await page.keyboard.press("ControlOrMeta+e");
      await page.getByRole("button", { name: server, exact: true }).click();

      const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);

      await download.saveAs(path);
      await page.keyboard.press("ControlOrMeta+i");
      await codeField(page).fill(await readFile(path, "utf8"));
      await expect(page.getByRole("list", { name: "TextDraws that were found" }).getByRole("button")).toHaveCount(3);
      await expect(page.getByRole("list", { name: "Could not be read" })).toHaveCount(0);
      await expect(page.getByRole("list", { name: "Guessed" })).toHaveCount(0);
      await bringIn(page, "Replace the document");

      const after = await readTextDraws(page);

      // The names are what they were, and so are the ids, which come from the names.
      expect(after).toEqual(before);
    });
  }

  test("gives back what the game does not read of a sprite, such as its shadow, from code that was exported with all setters", async ({ page }) => {
    await setTextDraws(page, [{ name: "Needle", text: "ld_beat:chit", font: EFont.SPRITE, shadow: 0, letterSize: { x: 0.29, y: 1.7999 } }]);

    const [before] = await readTextDraws(page);

    await page.keyboard.press("ControlOrMeta+e");
    await page.getByRole("button", { name: "All", exact: true }).click();
    await expect(codeField(page, SCRIPT_FIELD)).toContainText("TextDrawSetShadow(Needle, 0);");
    await page.getByRole("button", { name: "Copy", exact: true }).click();
    await expect.poll(async () => page.evaluate<string>("navigator.clipboard.readText()")).toContain("TextDrawSetShadow(Needle, 0);");
    await page.keyboard.press("Escape");
    await page.keyboard.press("ControlOrMeta+i");
    await codeField(page).fill(await page.evaluate<string>("navigator.clipboard.readText()"));
    await bringIn(page, "Replace the document");

    expect((await readTextDraws(page)).map(textdraw => ({ ...textdraw, id: before?.id }))).toEqual([before]);
  });

  test("says of a text with format arguments that is exported for SA-MP that only open.mp takes them", async ({ page }) => {
    const told = page.getByRole("list", { name: "What to know of the code" });

    await page.keyboard.press("ControlOrMeta+i");
    await codeField(page).fill("new Text:Score;\nScore = TextDrawCreate(10.0, 20.0, \"Score: %d\", score);");
    await bringIn(page, "Add to the document");
    await page.keyboard.press("ControlOrMeta+e");
    await expect(codeField(page, SCRIPT_FIELD)).toContainText("TextDrawCreate(10.0, 20.0, \"Score: %d\", score);");
    await expect(told.getByRole("button")).toHaveText([/The code takes score from its script/]);

    await page.getByRole("button", { name: "SA-MP", exact: true }).click();
    await expect(told.getByRole("button")).toHaveText([/The code takes score from its script/, /Score.*has format arguments.*only open\.mp takes/]);
  });

  test("reads whole numbers as the floats a script gets for them, and keeps a project that can be opened again when one is no number", async ({ page }) => {
    await setTextDraws(page, [{ name: "Mine" }]);
    await page.keyboard.press("ControlOrMeta+i");
    await codeField(page).fill("Car = TextDrawCreate(20, -1, \"_\");\nTextDrawFont(Car, 5);\nTextDrawSetPreviewRot(Car, Float:-6, 5, 25, 1.0);");
    await expect(page.getByRole("list", { name: "Could not be read" }).getByRole("button")).toHaveText([/The value of rotation x is.*Float:-6.*kept as written/]);
    await expect(page.getByRole("list", { name: "Guessed" })).toHaveCount(0);
    await bringIn(page, "Add to the document");
    await expect(page.locator("[data-slot=save-status]")).toHaveText(/^Saved/);

    const before = await readTextDraws(page);

    await page.reload();
    // The document is there before the editor shows, which is when it takes keys.
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await expect.poll(async () => readTextDraws(page)).toEqual(before);
    expect(before.map(textdraw => textdraw.name)).toEqual(["Mine", "Car"]);
    expect(before[1]?.position).toEqual({ x: 20, y: -1 });

    await page.keyboard.press("ControlOrMeta+e");
    await expect(codeField(page, SCRIPT_FIELD)).toContainText("TextDrawSetPreviewRot(Car, Float:-6, 5.0, 25.0, 1.0);");
  });

  test("writes what was imported under the names of its script, with its declarations, and what is added since where the script has room", async ({ page }) => {
    const script = "#define SLOTS 3\nnew Text:g_Shop[SLOTS];\nnew PlayerText:cardTD[MAX_PLAYERS][2], Text:gLogo = Text:INVALID_TEXT_DRAW;\ng_Shop[0] = TextDrawCreate(10.0, 20.0, \"Buy\");\ncardTD[playerid][0] = CreatePlayerTextDraw(playerid, 100.0, 20.0, \"Name\");\ncardTD[playerid][1] = CreatePlayerTextDraw(playerid, 100.0, 60.0, \"Rank\");\ngLogo = TextDrawCreate(300.0, 20.0, \"Logo\");";
    const code = codeField(page, SCRIPT_FIELD);
    const told = page.getByRole("list", { name: "What to know of the code" });

    await page.keyboard.press("ControlOrMeta+i");
    await codeField(page).fill(script);
    await bringIn(page, "Add to the document");
    await openPawn(page);

    for (const line of ["new Text:g_Shop[SLOTS];", "new PlayerText:cardTD[MAX_PLAYERS][2];", "new Text:gLogo = Text:INVALID_TEXT_DRAW;", "g_Shop[0] = TextDrawCreate(10.0, 20.0, \"Buy\");", "cardTD[playerid][1] = CreatePlayerTextDraw(playerid, 100.0, 60.0, \"Rank\");"]) {
      await expect(code).toContainText(line);
    }

    await expect(page.getByRole("button", { name: "All 4 are named as in the script" })).toBeVisible();

    // A copy goes beside what it is a copy of, and gets a variable of its own where there is no room.
    await layer(page, "g_Shop_0").click();
    await page.keyboard.press("ControlOrMeta+d");
    await layer(page, "cardTD_1").click();
    await page.keyboard.press("ControlOrMeta+d");
    await expect(page.getByRole("button", { name: "4 named as in the script, 2 added" })).toBeVisible();
    await expect(code).toContainText("g_Shop[1] = TextDrawCreate(");
    await expect(code).toContainText("new PlayerText:cardTD_2[MAX_PLAYERS];");
    await expect(told.getByRole("button", { name: /^Note: .*It is kept in g_Shop\[1\], the next free place of the array\./ })).toBeVisible();

    const full = told.getByRole("button", { name: /^Warning: cardTD_2 .*All 2 places of cardTD are taken/ });

    await full.click();
    expect(await readSelection(page)).toEqual(["cardTD_2"]);

    // The names are the script's, whatever the TextDraws are called here, in the dialog and after the project was opened again too.
    await layer(page, "gLogo").click();
    await property(page, "Name").fill("title");
    await page.keyboard.press("Enter");
    await expect(code).toContainText("gLogo = TextDrawCreate(300.0, 20.0, \"Logo\");");
    await expect(page.locator("[data-slot=save-status]")).toHaveText(/^Saved/);

    const written = await readPawn(page);

    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await expect.poll(async () => readPawn(page)).toBe(written);
    await page.keyboard.press("ControlOrMeta+e");

    const dialog = page.getByRole("dialog", { name: "Export to Pawn" });

    await expect(dialog.getByRole("button", { name: "As in the script", exact: true })).toHaveAttribute("aria-pressed", "true");
    await dialog.getByRole("button", { name: "Named", exact: true }).click();
    await expect(dialog.getByRole("button", { name: "Everything is written as it is" })).toBeVisible();
    await expect(codeField(page, SCRIPT_FIELD).last()).toContainText("new Text:title;");
    await dialog.getByRole("button", { name: "As in the script", exact: true }).click();
    await page.keyboard.press("Escape");

    // The code makes the same TextDraws when it is read again.
    const before = await readTextDraws(page);

    await page.keyboard.press("ControlOrMeta+i");
    await codeField(page).fill(`#define SLOTS 3\n${await readPawn(page)}`);
    await bringIn(page, "Replace the document");
    expect((await readTextDraws(page)).map(({ id: _id, name: _name, ...textdraw }) => textdraw)).toEqual(before.map(({ id: _id, name: _name, ...textdraw }) => textdraw));
  });

  test("declares each variable of code that has two of one name, as other editors write it, and says which has another name", async ({ page }) => {
    const code = codeField(page, SCRIPT_FIELD);

    await page.keyboard.press("ControlOrMeta+i");
    await codeField(page).fill("new Text:Textdraw0;\nTextdraw0 = TextDrawCreate(10.0, 20.0, \"A\");\n\nnew PlayerText:Textdraw0[MAX_PLAYERS];\nTextdraw0[playerid] = CreatePlayerTextDraw(playerid, 100.0, 20.0, \"B\");");
    await bringIn(page, "Add to the document");
    await openPawn(page);
    await expect(code).toContainText("new Text:Textdraw0;");
    await expect(code).toContainText("new PlayerText:Textdraw0_2[MAX_PLAYERS];");
    await expect(code).toContainText("Textdraw0_2[playerid] = CreatePlayerTextDraw(playerid, 100.0, 20.0, \"B\");");
    await expect(page.getByRole("button", { name: "1 named as in the script, 1 named otherwise" })).toBeVisible();
    await expect(page.getByRole("list", { name: "What to know of the code" }).getByRole("button", { name: /^Note: Textdraw0_2 .*The script has another Textdraw0, and only one can be declared\./ })).toBeVisible();
  });

  test("leaves the variables of a project that has something of its own as they are, and offers the names of the script there too", async ({ page }) => {
    const code = codeField(page, SCRIPT_FIELD);

    await setTextDraws(page, [{ name: "Mine" }]);
    await page.keyboard.press("ControlOrMeta+e");
    await expect(page.getByRole("button", { name: "Arrays" })).toBeVisible();
    await expect(page.getByRole("button", { name: "As in the script" })).toHaveCount(0);
    await page.keyboard.press("Escape");
    await page.keyboard.press("ControlOrMeta+i");
    await codeField(page).fill("new Text:td[2];\ntd[0] = TextDrawCreate(1.0, 2.0, \"A\");");
    await bringIn(page, "Add to the document");
    await page.keyboard.press("ControlOrMeta+e");
    await expect(code).toContainText("new Text:td_0;");
    await page.getByRole("button", { name: "As in the script" }).click();
    await expect(code).toContainText("new Text:td[2];");
    await expect(code).toContainText("td[1] = TextDrawCreate(0.0, 0.0, \"_\");");
  });

  test("writes what imported code computed back as it was, after the project was opened again too, until the value is changed", async ({ page }) => {
    const code = codeField(page, SCRIPT_FIELD);

    await page.keyboard.press("ControlOrMeta+i");
    await codeField(page).fill(SCRIPT);
    await expect(page.getByRole("list", { name: "TextDraws that were found" }).getByRole("button")).toHaveCount(3);
    await bringIn(page, "Add to the document");
    await expect(page.locator("[data-slot=save-status]")).toHaveText(/^Saved/);
    await page.reload();
    await layer(page, "hud_1").click();
    await page.keyboard.press("ControlOrMeta+e");

    await expect(code).toContainText("CreatePlayerTextDraw(playerid, GetHudX(playerid), 345.0, \"128\");");

    await page.keyboard.press("Escape");
    await page.getByRole("complementary", { name: "Properties" }).getByRole("spinbutton", { name: "Position X", exact: true }).fill("12");
    await page.keyboard.press("Enter");
    await page.keyboard.press("ControlOrMeta+e");

    await expect(code).toContainText("CreatePlayerTextDraw(playerid, 12.0, 345.0, \"128\");");
  });

  test("writes what imported code computed back for a duplicate and for a copy too, but not the place they were moved from", async ({ page }) => {
    const code = codeField(page, SCRIPT_FIELD);

    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.keyboard.press("ControlOrMeta+i");
    await codeField(page).fill("new Text:money;\nmoney = TextDrawCreate(MONEY_X, 80.0, \"$0\");\nTextDrawColour(money, gMoneyColor);");
    await expect(page.getByRole("list", { name: "TextDraws that were found" }).getByRole("button")).toHaveCount(1);
    await bringIn(page, "Add to the document");
    await page.keyboard.press("ControlOrMeta+d");
    await expect(layer(page, "money2")).toBeVisible();
    await page.keyboard.press("ControlOrMeta+c");
    await page.keyboard.press("ControlOrMeta+v");
    await expect(layer(page, "money3")).toBeVisible();
    await page.keyboard.press("ControlOrMeta+e");

    await expect(code).toContainText("money = TextDrawCreate(MONEY_X, 80.0, \"$0\");");

    for (const name of ["money", "money2", "money3"]) {
      await expect(code).toContainText(`TextDrawColour(${name}, gMoneyColor);`);
    }

    expect((await code.textContent())?.match(/MONEY_X/g)).toHaveLength(1);
  });
});
