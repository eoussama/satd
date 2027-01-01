import type { Locator, Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { openPawn, openText, readPawn, readText } from "./helpers/code.helper.ts";
import { canvasToWindow, property, readSteps, readTextDraws } from "./helpers/document.helper.ts";
import { groupRow, readUnits } from "./helpers/group.helper.ts";
import { command } from "./helpers/menu.helper.ts";
import { changeGold, keepShop, readPalettes } from "./helpers/palette.helper.ts";
import { pick, readPieces } from "./helpers/piece.helper.ts";
import { dropText, makePrefab, savePrefab } from "./helpers/prefab.helper.ts";
import { openEditor, pickFromMenu, renameDocument, waitUntilSaved } from "./helpers/project.helper.ts";
import { dragCanvas, showUnits } from "./helpers/tool.helper.ts";



/**
 * @description
 * Find the picker of a color that is set on something ready-made, once it is open
 *
 * @param page - The page the editor is on
 * @param name - What the color is called
 * @returns The picker
 */
function picker(page: Page, name: string = "Color"): Locator {
  return page.getByRole("dialog", { name, exact: true });
}

/**
 * @description
 * Read the colors of the TextDraws of the project, each once, with what each follows
 *
 * @param page - The page the editor is on
 * @returns The colors, as `f2c14eff gold`, in the order of the alphabet
 */
async function readFollowed(page: Page): Promise<Array<string>> {
  const colors = (await readTextDraws(page)).map(({ color, named }) => [color.toString(16).padStart(8, "0"), named?.color?.color].filter(Boolean).join(" "));

  return [...new Set(colors)].toSorted();
}

/**
 * @description
 * Draw a rounded button and have its color follow the gold, and that of its text the ink
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once its settings say so
 */
async function drawGolden(page: Page): Promise<void> {
  await keepShop(page);
  await pick(page, "rounded button");
  await dragCanvas(page, { x: 200, y: 200 }, { x: 320, y: 230 });
  await property(page, "Color").fill("gold");
  await page.keyboard.press("Enter");
  await property(page, "Text color").fill("ink");
  await page.keyboard.press("Enter");
  await expect(property(page, "Text color")).toHaveValue("ink");
}

const GOLDEN = ["10141fff ink", "f2c14eff gold"];

test.describe("what comes ready-made with the colors of palettes", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
    await showUnits(page);
  });

  test("follows one in each of its colors, from the picker and by its name, in every part, and is let go of with the color kept", async ({ page }) => {
    await keepShop(page);
    await pick(page, "rounded button");
    await dragCanvas(page, { x: 200, y: 200 }, { x: 320, y: 230 });

    const steps = await readSteps(page);

    await page.getByRole("button", { name: "Pick the color", exact: true }).click();
    await expect(picker(page).getByText("Not from a palette")).toBeVisible();
    await picker(page).getByRole("button", { name: "gold, 0xF2C14EFF" }).click();
    await expect(property(page, "Color")).toHaveValue("gold");
    await expect(page.getByRole("button", { name: "Pick the color", exact: true })).toHaveCSS("border-radius", /^(?!6px)/);
    expect(await readFollowed(page)).toEqual(["f2c14eff gold", "ffffffff"]);

    // Its own page tells of one use, however many parts it is drawn with.
    await picker(page).getByRole("button", { name: /^Change gold wherever/ }).click();
    await expect(page.getByText("Used once here")).toBeVisible();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await expect(picker(page)).toBeHidden();

    await property(page, "Text color").fill("$ink 50%");
    await page.keyboard.press("Enter");
    await expect(property(page, "Text color")).toHaveValue("ink 50%");
    expect(await readFollowed(page)).toEqual(["10141f80 ink", "f2c14eff gold"]);
    expect(await readSteps(page)).toBe(steps + 2);

    await changeGold(page, 0xFF0000FF);
    expect(await readFollowed(page)).toEqual(["10141f80 ink", "ff0000ff gold"]);
    await page.keyboard.press("ControlOrMeta+z");
    await expect(property(page, "Color")).toHaveValue("gold");
    expect(await readFollowed(page)).toEqual(["10141f80 ink", "f2c14eff gold"]);

    await page.getByRole("button", { name: "Pick the color", exact: true }).click();
    await picker(page).getByRole("button", { name: "Let go of gold, and keep the color" }).click();
    await expect(property(page, "Color")).toHaveValue("0xF2C14EFF");
    await page.keyboard.press("Escape");
    expect(await readFollowed(page)).toEqual(["10141f80 ink", "f2c14eff"]);
  });

  test("follows one together with others of its kind that have other colors, and from the command menu", async ({ page }) => {
    await drawGolden(page);
    await pick(page, "rounded button");
    await dragCanvas(page, { x: 200, y: 260 }, { x: 320, y: 290 });
    await page.evaluate("window.__SATD__.document.getState().select([], window.__SATD__.document.getState().history.present.state.groups.map(({ id }) => id))");
    await expect(property(page, "Color")).toHaveAttribute("placeholder", "Mixed");
    await property(page, "Color").fill("ink");
    await page.keyboard.press("Enter");
    await expect(property(page, "Color")).toHaveValue("ink");
    expect((await readPieces(page)).map(({ named }) => named?.color)).toEqual([{ palette: "shop", color: "ink" }, { palette: "shop", color: "ink" }]);

    await command(page, "text color", /^Text color/);
    await page.keyboard.type("gold");
    await expect(page.getByRole("option").first()).toHaveAccessibleName("gold, Los Santos, 0xF2C14EFF");
    await page.keyboard.press("Enter");
    await expect(property(page, "Text color")).toHaveValue("gold");
    expect(await readFollowed(page)).toEqual(GOLDEN);
  });

  test("is given one with its name by the pipette, which takes it from what is ready-made just the same", async ({ page }) => {
    await drawGolden(page);
    await pick(page, "progress");
    await dragCanvas(page, { x: 200, y: 260 }, { x: 320, y: 272 });
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("i");

    const { x, y } = await canvasToWindow(page, { x: 210, y: 215 });

    await page.mouse.move(x, y);
    await expect(page.locator("[data-slot=color-lens]")).toContainText("gold0xF2C14EFF");
    await page.mouse.click(x, y);
    await expect(property(page, "Color")).toHaveValue("gold");
    expect((await readPieces(page)).find(({ kind }) => kind === "bar")?.named).toEqual({ color: { palette: "shop", color: "gold" } });
  });

  test("makes a palette of its colors, each once however many parts have it, and adds one to that", async ({ page }) => {
    await pick(page, "progress");
    await dragCanvas(page, { x: 200, y: 260 }, { x: 320, y: 272 });
    await property(page, "Color").fill("#5FD3A1");
    await page.keyboard.press("Enter");
    await pick(page, "gradient");
    await dragCanvas(page, { x: 200, y: 290 }, { x: 320, y: 330 });
    await property(page, "From").fill("#5FD3A1");
    await page.keyboard.press("Enter");
    await renameDocument(page, "Bank");
    await page.keyboard.press("Escape");
    await page.evaluate("window.__SATD__.document.getState().select([])");

    const palettes = page.getByRole("region", { name: "Palettes" });

    await palettes.getByRole("button", { name: "New palette" }).press("Enter");
    await page.getByRole("menuitem", { name: "From this project's colors" }).click();
    await page.keyboard.press("Enter");
    // The twelve strips of a gradient have eleven more colors, none of which anybody set.
    await expect.poll(async () => readPalettes(page)).toEqual(["Bank: green 5fd3a1ff"]);
    expect((await readPieces(page)).map(({ kind, named }) => `${kind} ${Object.keys(named ?? {}).join()}`)).toEqual(["bar color", "gradient from"]);

    await groupRow(page, "Progress bar").click();
    await property(page, "Color").fill("#E5484D");
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Pick the color", exact: true }).click();
    await picker(page).getByRole("button", { name: "Add this color to Bank" }).click();
    await page.keyboard.type("siren");
    await page.keyboard.press("Enter");
    await expect(property(page, "Color")).toHaveValue("siren");
  });

  test("says them by their names in the text and in the code, takes what is typed there, and is so once the editor is opened anew", async ({ page }) => {
    await drawGolden(page);

    const field = await openText(page);
    const said = field.locator(".cm-line", { hasText: "piece-settings:" });

    // It shows the parts that are selected, which stand below what the group says.
    await field.click();
    await page.keyboard.press("ControlOrMeta+Home");
    await expect(said).toContainText("\"color\" $gold");
    await expect(said).toContainText("\"text-color\" $ink");
    await said.getByText("$gold", { exact: true }).dblclick();
    await page.keyboard.type("ink");
    await page.getByRole("application", { name: "Canvas" }).focus();
    await expect(property(page, "Color")).toHaveValue("ink");
    expect(await readText(page)).toContain("\"color\" $ink");
    await page.keyboard.press("ControlOrMeta+z");
    await expect(property(page, "Color")).toHaveValue("gold");
    await expect.poll(async () => readText(page)).toContain("\"color\" $gold");

    await openPawn(page);
    await page.getByRole("button", { name: "Options of the code" }).click();
    await page.getByRole("group", { name: "Palette colors" }).getByRole("button", { name: "Names" }).click();
    await page.keyboard.press("Escape");
    await expect.poll(async () => readPawn(page)).toContain("TextDrawColour(button_label, COLOR_INK);");
    expect((await readPawn(page)).match(/COLOR_GOLD\);/g)).toHaveLength(6);

    await waitUntilSaved(page);
    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    expect(await readFollowed(page)).toEqual(GOLDEN);
    expect((await readPieces(page))[0]?.named).toEqual({ "color": { palette: "shop", color: "gold" }, "text-color": { palette: "shop", color: "ink" } });
  });

  test("brings its palette to another browser, as a prefab in a file and pasted from the clipboard, and goes back with an undo", async ({ page, browser, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await drawGolden(page);
    await page.keyboard.press("Escape");
    await groupRow(page, "Rounded button").click();
    await page.keyboard.press("ControlOrMeta+c");
    await expect.poll(async () => page.evaluate<string>("navigator.clipboard.readText()")).toContain("Los Santos");

    const copied = await page.evaluate<string>("navigator.clipboard.readText()");

    await page.getByRole("textbox", { name: "Name", exact: true }).fill("Buy");
    await page.keyboard.press("Enter");
    await makePrefab(page, "Buy");
    await changeGold(page, 0xFF0000FF);
    expect(await readFollowed(page)).toEqual(["10141fff ink", "ff0000ff gold"]);

    // It is kept a moment later in the prefab, which nobody has open.
    await expect.poll(async () => page.evaluate("window.__SATD__.prefab.getState().prefabs[0]?.document.textdraws[0]?.color")).toBe(0xFF0000FF);

    const text = await savePrefab(page, "Buy");
    const elsewhere = await browser.newContext({ permissions: ["clipboard-read", "clipboard-write"] });
    const other = await elsewhere.newPage();

    await openEditor(other);
    await showUnits(other);
    await dropText(other, "Buy.tdp", text);
    await expect.poll(async () => other.evaluate("window.__SATD__.prefab.getState().prefabs.length")).toBe(1);
    expect(await readPalettes(other)).toEqual([]);
    await pick(other, "buy");
    await other.keyboard.press("Enter");
    await expect.poll(async () => readFollowed(other)).toEqual(["10141fff ink", "ff0000ff gold"]);
    await other.keyboard.press("ControlOrMeta+z");
    expect(await readUnits(other)).toEqual([]);

    // What was copied before has the gold of then, and no palette is here that says another one.
    await pickFromMenu(other, "New project");
    await other.evaluate(`navigator.clipboard.writeText(${JSON.stringify(copied)})`);
    await other.getByRole("application", { name: "Canvas" }).focus();
    await other.keyboard.press("ControlOrMeta+v");
    await expect.poll(async () => readFollowed(other)).toEqual(GOLDEN);
    await expect(property(other, "Color")).toHaveValue("gold");
    await other.keyboard.press("ControlOrMeta+z");
    expect(await other.evaluate("window.__SATD__.document.getState().history.present.state.palettes.length")).toBe(0);
    await other.keyboard.press("ControlOrMeta+Shift+z");
    await expect(property(other, "Color")).toHaveValue("gold");
    await elsewhere.close();
  });

  test("says how thick the dots of a ring are at most, while they are thinner than what they are set to", async ({ page }) => {
    await pick(page, "radial progress");
    await page.keyboard.press("Enter");

    const section = page.getByRole("region", { name: "Radial progress" });

    await expect(section).toContainText("At most 4.9 with 24 dots, so that a gap stays between them.");
    await page.getByRole("slider", { name: "Dots" }).focus();
    await page.keyboard.press("End");
    await expect(section).not.toContainText("At most");
    await page.keyboard.press("Home");
    await expect(section).not.toContainText("At most");
    await property(page, "Thickness").fill("20");
    await page.keyboard.press("Enter");
    await expect(section).toContainText(/At most [\d.]+ with 8 dots, so that a gap stays between them\./);
  });
});
