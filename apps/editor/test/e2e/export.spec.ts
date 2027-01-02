import type { Page } from "@playwright/test";

import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";
import { createTextDraw, EFont, EScope } from "@satd/model";
import { EAccentStyle, EFloatStyle, EPawnTarget, ESetterPolicy, EVariableShape, exportPawn } from "@satd/pawn";

import { codeField, SCRIPT_FIELD } from "./helpers/code.helper.ts";
import { layer, readSelection, setTextDraws } from "./helpers/document.helper.ts";
import { command } from "./helpers/menu.helper.ts";
import { closeSettings, openEditor, openSettings, pickFromMenu, recordShortcut, renameDocument, toast, waitUntilSaved } from "./helpers/project.helper.ts";
import { beginProject } from "./helpers/start.helper.ts";



const VALUES = [
  { name: "Speed", text: "128 km/h", scope: EScope.PLAYER, position: { x: 320.1, y: 240 }, letterSize: { x: 0.29, y: 1.8 }, outline: 1, shadow: 0 },
  { name: "Needle", text: "hud:radardisc", font: EFont.SPRITE, position: { x: 100, y: 100 }, textSize: { x: 40, y: 40 } },
  { name: "Señal", text: "Año", position: { x: 20, y: 20 } },
];

const TEXTDRAWS = VALUES.map(value => createTextDraw({ id: value.name, ...value }));

/**
 * @description
 * Open the dialog that writes the project as Pawn code, from the File menu
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once the dialog shows
 */
async function openExport(page: Page): Promise<void> {
  await pickFromMenu(page, /^Export to Pawn/, "Export");
  await expect(page.getByRole("dialog", { name: "Export to Pawn" })).toBeVisible();
}

/**
 * @description
 * Copy the code from the dialog, and read it back from the clipboard
 *
 * @param page - The page the editor is on
 * @returns The code
 */
async function copy(page: Page): Promise<string> {
  await page.evaluate("navigator.clipboard.writeText('')");
  await page.getByRole("button", { name: "Copy", exact: true }).click();
  await expect.poll(async () => page.evaluate<string>("navigator.clipboard.readText()")).not.toBe("");

  return page.evaluate<string>("navigator.clipboard.readText()");
}

test.describe("the export to Pawn", () => {
  test.beforeEach(async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openEditor(page);
    await setTextDraws(page, VALUES);
  });

  test("copies the code for open.mp and for SA-MP, as the package writes it", async ({ page }) => {
    await openExport(page);
    await expect(page.getByRole("button", { name: "Copy", exact: true })).toBeFocused();

    expect(await copy(page)).toBe(exportPawn(TEXTDRAWS, { target: EPawnTarget.OPEN_MP }).code);
    await expect(toast(page, "Copied the code of 3 TextDraws for open.mp").first()).toBeVisible();

    await page.getByRole("button", { name: "SA-MP", exact: true }).click();

    expect(await copy(page)).toBe(exportPawn(TEXTDRAWS, { target: EPawnTarget.SAMP }).code);
    await expect(toast(page, "Copied the code of 3 TextDraws for SA-MP").first()).toBeVisible();
  });

  test("says which server the code is for once it is copied, and copies it for the other one from there", async ({ page }) => {
    const read = async (): Promise<string> => page.evaluate<string>("navigator.clipboard.readText()");

    await command(page, "copy as pawn", /^Copy as Pawn/);

    const first = toast(page, "Copied the code of 3 TextDraws for open.mp");

    await expect(first).toBeVisible();
    expect(await read()).toBe(exportPawn(TEXTDRAWS, { target: EPawnTarget.OPEN_MP }).code);

    await first.getByRole("button", { name: "Copy for SA-MP" }).click();
    await expect(toast(page, "Copied the code of 3 TextDraws for SA-MP")).toBeVisible();
    await expect(first).toHaveCount(0);
    expect(await read()).toBe(exportPawn(TEXTDRAWS, { target: EPawnTarget.SAMP }).code);

    // The dialog has the server that was picked there, and its own message is at hand over it as well.
    await openExport(page);
    await expect(page.getByRole("button", { name: "SA-MP", exact: true })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Copy", exact: true }).click();
    await toast(page, "Copied the code of 3 TextDraws for SA-MP").last().getByRole("button", { name: "Copy for open.mp" }).click();
    await expect(page.getByRole("button", { name: "open.mp", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect.poll(read).toBe(exportPawn(TEXTDRAWS, { target: EPawnTarget.OPEN_MP }).code);
    await expect(page.getByRole("dialog", { name: "Export to Pawn" })).toBeVisible();
  });

  test("copies on a page that did not come over https, which has no clipboard, and leaves the focus where it was", async ({ page }) => {
    await page.addInitScript("delete Navigator.prototype.clipboard; delete window.ClipboardItem;");
    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await setTextDraws(page, [{ name: "Speed", text: "120" }]);
    expect(await page.evaluate("'clipboard' in navigator")).toBe(false);

    /**
     * @description
     * Paste what was copied into the search over the layers, which has the focus after that
     *
     * @returns What the field takes of it
     */
    const paste = async (): Promise<string> => {
      const field = page.getByRole("searchbox", { name: "Find a layer" });

      await field.fill("");
      await page.keyboard.press("ControlOrMeta+v");

      return field.inputValue();
    };

    await pickFromMenu(page, /^Copy as Pawn/, "Export");
    await expect(toast(page, "Copied the code of 1 TextDraw for open.mp")).toBeVisible();
    expect(await paste()).toContain("TextDrawCreate");

    await pickFromMenu(page, "Copy guide for AI chats", "Export");
    await expect(toast(page, /^Copied the guide/)).toBeVisible();
    expect(await paste()).toContain("Writing TextDraw screens as text");

    // From within a dialog, which keeps the focus in it.
    await openExport(page);

    const button = page.getByRole("dialog").getByRole("button", { name: "Copy", exact: true });

    await button.click();
    await expect(toast(page, "Copied the code of 1 TextDraw for open.mp").first()).toBeVisible();
    await expect(button).toBeFocused();
    await page.keyboard.press("Escape");

    // And from the keys, for the canvas of another window.
    await page.getByRole("searchbox", { name: "Find a layer" }).fill("");
    await layer(page, "Speed").click();
    await page.keyboard.press("ControlOrMeta+c");
    expect(await paste()).toContain("\"Speed\"");
    await expect(toast(page, /did not let the editor write/)).toHaveCount(0);
  });

  test("copies from the menu within the click alone, though nothing that makes the texts was loaded before the menu opened", async ({ page }) => {
    await page.addInitScript(`(() => {
      // The parts of the editor are loaded ahead once it has nothing else to do, which it never has here.
      window.requestIdleCallback = () => 0;

      // Refuses what is promised, and whatever comes once the event is over, as Safari does when anything else wrote to the clipboard meanwhile.
      const refuse = async () => { throw new DOMException("Not now.", "NotAllowedError"); };
      window.copied = "";
      navigator.clipboard.write = refuse;
      navigator.clipboard.writeText = async (text) => window.event === undefined ? refuse() : void (window.copied = text);
    })()`);
    await page.reload();
    await setTextDraws(page, [{ name: "Speed", text: "120" }]);

    for (const [item, copied] of [["Copy guide for AI chats", /^# Writing TextDraw screens as text[\s\S]*Speed/], [/^Copy as Pawn/, /TextDrawCreate/]] as const) {
      await page.getByRole("banner").getByRole("button", { name: "Export", exact: true }).click();
      await expect(page.getByRole("menu")).toBeVisible();
      await page.waitForLoadState("networkidle");
      await page.getByRole("menuitem", { name: item }).click();
      await expect(toast(page, /^Copied the/).last()).toBeVisible();
      expect(await page.evaluate("window.copied")).toMatch(copied);
    }
  });

  test("shows the code live as its options change, and keeps them with the project", async ({ page }) => {
    const code = codeField(page, SCRIPT_FIELD);

    await openExport(page);
    await expect(code).toContainText("new PlayerText:Speed[MAX_PLAYERS];");

    await page.getByRole("switch", { name: "Functions" }).click();
    await page.getByRole("textbox", { name: "Function name" }).fill("Hud");
    await page.getByRole("button", { name: "Arrays" }).click();
    await page.getByRole("button", { name: "All", exact: true }).click();
    await page.getByRole("button", { name: "More" }).click();
    await page.getByRole("button", { name: "4 spaces" }).click();

    await expect(code).toContainText("stock CreatePlayerHud(playerid)");
    await expect(code).toContainText("PlayerTextDraws[playerid][0] = CreatePlayerTextDraw(playerid, 320.1, 240.0, \"128 km/h\");");

    const asked = { functions: true, functionName: "Hud", variables: EVariableShape.ARRAY, setters: ESetterPolicy.ALL, indent: "    " };

    expect(await copy(page)).toBe(exportPawn(TEXTDRAWS, asked).code);

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Export to Pawn" })).toHaveCount(0);
    await waitUntilSaved(page);
    await page.reload();
    await openExport(page);

    expect(await copy(page)).toBe(exportPawn(TEXTDRAWS, asked).code);

    // Another project is written as every new one is.
    await page.keyboard.press("Escape");
    await beginProject(page);
    await setTextDraws(page, VALUES);
    await openExport(page);

    expect(await copy(page)).toBe(exportPawn(TEXTDRAWS).code);
  });

  test("brings the options under More into view in a window that is too low for them", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 640 });
    await openExport(page);
    await page.getByRole("button", { name: "More" }).click();

    await expect(page.getByRole("switch", { name: "Declarations" })).toBeInViewport();
  });

  test("downloads the code as a script named after the project, in the bytes its letters need", async ({ page }) => {
    await renameDocument(page, "Speedometer");
    await openExport(page);
    await expect(page.getByText(/^Speedometer\.pwn, 3 TextDraws, \d+ lines$/)).toBeVisible();

    const [plain] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);

    expect(plain.suggestedFilename()).toBe("Speedometer.pwn");
    expect(await readFile(await plain.path(), "utf8")).toBe(exportPawn(TEXTDRAWS).code);

    await page.getByRole("button", { name: "More" }).click();
    await page.getByRole("button", { name: "Bytes" }).click();

    const [raw] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
    const { code } = exportPawn(TEXTDRAWS, { accents: EAccentStyle.RAW });

    // The letter is the one byte the game has it at, where a file of UTF-8 would hold two.
    expect(await readFile(await raw.path(), "latin1")).toBe(code);
    expect(code).toContain("\"A\u00AEo\"");
  });

  test("lists what cannot be written as it is, and shows the lines of its TextDraw", async ({ page }) => {
    await openExport(page);

    const list = page.getByRole("list", { name: "Could not be written as it is" });

    await expect(list.getByRole("button")).toHaveText([/Señal.*exported as Se_al/]);

    await page.getByRole("button", { name: "Classic" }).click();
    await expect(list.getByRole("button")).toHaveCount(2);
    expect(exportPawn(TEXTDRAWS, { floatStyle: EFloatStyle.CLASSIC }).issues).toHaveLength(2);

    await list.getByRole("button", { name: /Señal/ }).click();

    await expect(page.locator(".cm-picked")).toHaveText([/^Se_al = TextDrawCreate/]);
    await expect(page.locator("[data-slot=code-mark]")).toHaveCount(2);

    // Over the canvas a click in the code selects nothing on it.
    await codeField(page, SCRIPT_FIELD).getByText("Needle = ").click();
    expect(await readSelection(page)).toEqual([]);
  });

  test("writes the selection alone when that is asked for", async ({ page }) => {
    await layer(page, "Needle").click();
    await openExport(page);
    await page.getByRole("button", { name: "Selected 1" }).click();

    expect(await copy(page)).toBe(exportPawn(TEXTDRAWS.slice(1, 2)).code);
  });

  test("lets the code be selected and copied by hand, without the numbers of its lines", async ({ page }) => {
    await setTextDraws(page, Array.from({ length: 60 }, (_, index) => ({ name: `Td${index}`, text: `Text ${index}`, outline: 1 })));
    await page.keyboard.press("ControlOrMeta+e");

    const code = codeField(page, SCRIPT_FIELD);

    await code.click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("ControlOrMeta+c");

    const textdraws = Array.from({ length: 60 }, (_, index) => createTextDraw({ id: `${index}`, name: `Td${index}`, text: `Text ${index}`, outline: 1 }));

    await expect.poll(async () => page.evaluate<string>("navigator.clipboard.readText()")).toBe(exportPawn(textdraws).code);

    // It is searched like any code too, and Escape closes the search before it closes the dialog.
    await page.keyboard.press("ControlOrMeta+f");
    await page.getByRole("textbox", { name: "Find" }).pressSequentially("Text 47");
    await page.keyboard.press("Enter");
    await expect(page.locator(".cm-searchMatch-selected")).toBeInViewport();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Export to Pawn" })).toBeVisible();
  });

  test("gives the focus back to what had it, after another dialog took its place too", async ({ page }) => {
    const layers = page.getByRole("tree", { name: "Layers" });

    await layers.focus();
    await page.keyboard.press("ControlOrMeta+e");
    await expect(page.getByRole("button", { name: "Copy", exact: true })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(layers).toBeFocused();

    await page.keyboard.press("ControlOrMeta+e");
    await page.keyboard.press("ControlOrMeta+i");
    await expect(page.getByRole("textbox", { name: "Pawn code" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(layers).toBeFocused();
  });

  test("opens and closes with its shortcut, which the user can change", async ({ page }) => {
    const dialog = page.getByRole("dialog", { name: "Export to Pawn" });

    await page.keyboard.press("ControlOrMeta+e");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("ControlOrMeta+e");
    await expect(dialog).toHaveCount(0);

    await openSettings(page, "Shortcuts");
    await recordShortcut(page, "Add a shortcut to Export to Pawn", "F9");
    await closeSettings(page);
    await page.keyboard.press("F9");
    await expect(dialog).toBeVisible();
  });
});
