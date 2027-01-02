import type { Locator, Page } from "@playwright/test";
import type { ITextDraw } from "@satd/model";

import { expect, test } from "@playwright/test";
import { createTextDraw, EFont } from "@satd/model";

import { buildGameFiles } from "../../src/test/game.ts";
import { buildModelFiles } from "../../src/test/models.ts";
import { expectAccessible, readStop, walk } from "./helpers/access.helper.ts";
import { codeField, openPawn, openText } from "./helpers/code.helper.ts";
import { addTextDraw, canvasText, layer, property, setTextDraws, tool } from "./helpers/document.helper.ts";
import { playGame, removeFolder, writeFolder } from "./helpers/game.helper.ts";
import { groupRow, setNest } from "./helpers/group.helper.ts";
import { pullGuide } from "./helpers/guide.helper.ts";
import { activeRow, command, menuRow, openMenu } from "./helpers/menu.helper.ts";
import { followGold } from "./helpers/palette.helper.ts";
import { pick } from "./helpers/piece.helper.ts";
import { editOriginal, makePrefab, prefabNotice, prefabPicker, sayText } from "./helpers/prefab.helper.ts";
import { openEditor, openSettings, pickFromMenu, renameDocument, tab, toast, waitUntilSaved } from "./helpers/project.helper.ts";
import { givenField, makeCard, settingButton, settingsSection } from "./helpers/setting.helper.ts";
import { beginEmpty, beginProject } from "./helpers/start.helper.ts";
import { haveUsed, reminder } from "./helpers/support.helper.ts";
import { goToStep, NEVER_VISITED, visitFirst } from "./helpers/visit.helper.ts";



/**
 * @description
 * One TextDraw of each kind, one of them with a text the game does not take
 */
const KINDS: ReadonlyArray<ITextDraw> = [
  createTextDraw({ id: "Title", name: "Title", text: "Hello ~n~world", position: { x: 100, y: 100 } }),
  createTextDraw({ id: "Panel", name: "Panel", text: "_", useBox: true, boxColor: 0x736FEEFF, letterSize: { x: 0, y: 5 }, position: { x: 100, y: 200 }, textSize: { x: 300, y: 0 } }),
  createTextDraw({ id: "Logo", name: "Logo", font: EFont.SPRITE, text: "LD_TEST:chit", position: { x: 400, y: 100 }, textSize: { x: 64, y: 64 } }),
  createTextDraw({ id: "Car", name: "Car", font: EFont.PREVIEW, text: "_", position: { x: 400, y: 200 }, textSize: { x: 96, y: 96 }, preview: { model: 411, vehicleColors: [3, 1] } }),
  createTextDraw({ id: "Long", name: "Long", text: "~r~".padEnd(900, "x"), position: { x: 10, y: 10 } }),
];

/*
 * Every screen and every dialog of the editor, read by axe: a control with no name, a role that is not what a thing does, a state that is not said
 * and words that do not stand out from what they are on fail here. What is on the canvas itself is a picture, which axe cannot read.
 */

/**
 * @description
 * Read whether a dialog has to be scrolled sideways, and whether it is in the window
 *
 * @param dialog - The dialog
 * @returns How many pixels of it lie beside what shows, and whether the window holds all of its frame
 */
async function readOverflow(dialog: Locator): Promise<{ readonly sideways: number; readonly isInWindow: boolean }> {
  const sideways = await dialog.evaluate(element => element.scrollWidth - element.clientWidth);
  const { x, y, width, height } = (await dialog.boundingBox())!;
  const window = dialog.page().viewportSize()!;

  return { sideways, isInWindow: x >= 0 && y >= 0 && x + width <= window.width && y + height <= window.height };
}

/**
 * @description
 * Find what is pressed with the pointer and is less than 24 pixels wide or tall to it: a press 11 pixels from its middle, any of the four ways, is on something else.
 * What is cut by the edge of what scrolls is left out, and so is what lies under the handle of the line between the halves of the side panel there.
 * What the card of the tour lies over is no smaller for it: the card goes away.
 *
 * @param page - The page the editor is on
 * @returns What each is called
 */
async function findSmall(page: Page): Promise<Array<string>> {
  return page.evaluate<Array<string>>(`[...document.querySelectorAll("button, a[href], [role=tab], [role=switch], [data-row-action]")].flatMap((element) => {
    const handle = document.querySelector("[role=separator][aria-label='Resize properties and layers']")?.getBoundingClientRect();
    const { x, y, width, height } = element.getBoundingClientRect();
    const [middle, center] = [x + width / 2, y + height / 2];
    const isHit = (dx, dy) => {
      const hit = document.elementFromPoint(middle + dx, center + dy);
      const card = hit?.closest("[data-area=tour]") ?? null;

      return element.contains(hit) || (card !== null && !card.contains(element));
    };
    const isCut = [...document.querySelectorAll("[data-area-start], .overflow-y-auto")].some((area) => {
      const { top, bottom } = area.getBoundingClientRect();
      const end = handle !== undefined && handle.top < bottom && handle.bottom > bottom ? handle.top : bottom;

      return area.contains(element) && (center - 12 < top || center + 12 > end);
    });

    return !isHit(0, 0) || isCut || [[-11, 0], [11, 0], [0, -11], [0, 11]].every(([dx, dy]) => isHit(dx, dy)) ? [] : [element.getAttribute("aria-label") ?? element.textContent];
  })`);
}

test.describe("every screen, for everybody", () => {
  test.beforeEach(async ({ page }) => {
    // Nothing is measured in the middle of fading in.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openEditor(page);
  });

  test("holds for the frame, empty and with TextDraws of every kind selected alone and together", async ({ page }) => {
    // The whole editor is read a dozen times.
    test.slow();
    await expectAccessible(page, "the empty editor");
    await setTextDraws(page, KINDS);

    for (const { name } of KINDS) {
      await layer(page, name).click();
      await expectAccessible(page, `${name} selected`);
    }

    await page.keyboard.press("ControlOrMeta+a");
    await expectAccessible(page, "everything selected");

    await pullGuide(page, "left", { x: 360, y: 60 });
    await expect(page.getByRole("group", { name: "Properties of the guide" })).toBeVisible();
    await expectAccessible(page, "a guide selected");

    await page.getByRole("tab", { name: /^Issues/ }).click();
    await expect(page.getByRole("list", { name: "Issues" })).toBeVisible();
    await expectAccessible(page, "the issues");

    // What the game ignores is in the panel too when the settings ask for it. It is dimmed as a whole there, for the eye to pass over it,
    // but for whoever asks the system for more contrast.
    await page.emulateMedia({ contrast: "more" });
    await page.evaluate("window.__SATD__.settings.getState().setEditor({ showIgnored: true })");
    await page.getByRole("tab", { name: "Layers" }).click();
    await layer(page, "Logo").click();
    await page.keyboard.press("ControlOrMeta+Shift+l");
    await layer(page, "Title").hover();
    await expectAccessible(page, "a locked layer, one pointed at, and what the game ignores");
  });

  test("holds for the search of the layers, with what is found and with nothing", async ({ page }) => {
    await setTextDraws(page, [...KINDS, createTextDraw({ id: "Buy", name: "Buy", text: "BUY", textSize: { x: 60, y: 12 }, selectable: true })]);

    const field = page.getByRole("searchbox", { name: "Find a layer" });

    await field.fill("click");
    await expect(layer(page, "Buy")).toHaveAccessibleName("Buy BUY, Text, players can click it");
    await expectAccessible(page, "a search that finds a layer");
    await field.fill("speedometer");
    await expect(page.getByRole("button", { name: "Show all", exact: true })).toBeVisible();
    await expectAccessible(page, "a search that finds nothing");
    expect(await findSmall(page)).toEqual([]);

    await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" });
    await field.fill("click");
    await layer(page, "Buy").click();
    await expect(layer(page, "Buy").locator("[data-slot=click-mark]")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expectAccessible(page, "a layer that is found and selected in a contrast theme");
  });

  test("holds for the pictures to lay a project over, and for all of what the game shows", async ({ page }) => {
    await page.evaluate("window.__SATD__.view.getState().setBackground({ kind: 'picture', color: 255 })");
    await page.getByRole("region", { name: "What the game shows" }).getByRole("button", { name: "Show all" }).click();
    await expectAccessible(page, "the pictures and what the game shows");
    expect(await findSmall(page)).toEqual([]);
  });

  test("calls every field of the properties by the words that stand beside it", async ({ page }) => {
    await setTextDraws(page, KINDS);
    await page.evaluate("window.__SATD__.settings.getState().setEditor({ showIgnored: true })");

    for (const { name } of KINDS) {
      await layer(page, name).click();

      const others = await page.evaluate<Array<string>>(`[...document.querySelectorAll("[data-slot=property-row]")].flatMap((row) => {
        const label = row.querySelector("span").textContent.toLowerCase();

        return [...row.querySelectorAll("input:not([aria-hidden]), textarea, [role=switch], [role=combobox]")]
          .map(field => field.getAttribute("aria-label"))
          .filter(called => !called.toLowerCase().includes(label))
          .map(called => label + ": " + called);
      })`);

      expect(others, name).toEqual([]);
    }
  });

  test("holds for groups, closed and open in the layers, with what is hidden and locked of them, and in the properties", async ({ page }) => {
    await setNest(page, "A", { Card: ["B", { Buttons: ["C", "p1"] }] }, "E");
    await layer(page, "E").click();
    await layer(page, "E").locator("[data-row-action=lock]").click();
    await expectAccessible(page, "groups that are closed");
    await groupRow(page, "Card").first().click();
    await page.keyboard.press("Enter");
    await expect(groupRow(page, "Buttons").first()).toHaveAttribute("aria-expanded", "false");
    await groupRow(page, "Buttons").first().click();
    await page.evaluate("window.__SATD__.document.getState().setHidden(['C'], true)");
    await expect(property(page, "Size, width")).toBeVisible();
    await expectAccessible(page, "a group in another, with something hidden in it");
    expect(await findSmall(page)).toEqual([]);

    const labels = await page.evaluate<Array<string>>(`[...document.querySelectorAll("[data-slot=property-row]")].flatMap((row) => {
      const label = row.querySelector("span").textContent.toLowerCase();

      return label !== "position" && label !== "size" ? [] : [...row.querySelectorAll("input:not([aria-hidden])")].map(field => field.getAttribute("aria-label")).filter(called => !called.toLowerCase().includes(label));
    })`);

    expect(labels).toEqual([]);

    await page.keyboard.press("Shift+Enter");
    await page.emulateMedia({ colorScheme: "light" });
    await expectAccessible(page, "a group in the light look");
    await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" });
    await expectAccessible(page, "a group in a contrast theme");

    // A fill has no color there, so what tells some from all, and where a row would land, is drawn as a line.
    const dot = groupRow(page, "Buttons").first().locator("[data-row-action=hide] > span");
    const [from, over] = [(await layer(page, "B").boundingBox())!, (await layer(page, "A").boundingBox())!];

    expect(await dot.evaluate(element => element.clientWidth === 0 && element.offsetWidth >= 4)).toBe(true);

    await page.mouse.move(from.x + 80, from.y + 14);
    await page.mouse.down();
    await page.mouse.move(over.x + 80, over.y + 26, { steps: 4 });
    await expect(page.locator("[data-drop-line]")).toHaveCSS("border-top-width", "2px");
    await page.keyboard.press("Escape");
    await page.mouse.up();
  });

  test("holds for prefabs: the picker with and without any, a copy that was changed and is behind, and the tab of an original", async ({ page }) => {
    test.slow();
    await setNest(page, "A", { Card: ["B", "C"] });
    await tool(page, "Prefab").click();
    await expect(prefabPicker(page)).toContainText("A prefab is a group you save once");
    await expectAccessible(page, "the picker of prefabs while there is none");
    await page.keyboard.press("Escape");

    await makePrefab(page, "Card");
    await tool(page, "Prefab").click();
    await expect(page.getByRole("searchbox", { name: "Search prefabs" })).toBeFocused();
    await expectAccessible(page, "the picker of prefabs");
    expect(await findSmall(page)).toEqual([]);
    await prefabPicker(page).getByRole("button", { name: "More of Card" }).click();
    await expectAccessible(page, "what is done with a prefab");
    await page.getByRole("menuitem", { name: "Rename" }).click();
    await expect(page.getByRole("textbox", { name: "Prefab name" })).toBeFocused();
    await expectAccessible(page, "the name of a prefab as it is typed");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await page.keyboard.press("v");

    await sayText(page, "B", "hud:arrow");
    await editOriginal(page, "Card");
    await expectAccessible(page, "the tab of a prefab");
    await sayText(page, "C", "hud:skipicon");
    await waitUntilSaved(page);
    await tab(page, "Untitled").click();
    await groupRow(page, "Card").click();
    await page.keyboard.press("ControlOrMeta+z");
    await expect(prefabNotice(page)).toBeVisible();

    for (const colorScheme of ["dark", "light"] as const) {
      await page.emulateMedia({ colorScheme });
      await expectAccessible(page, `a copy that is behind in the ${colorScheme} look`);
    }

    expect(await findSmall(page)).toEqual([]);
    await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" });
    await expectAccessible(page, "a copy that is behind in a contrast theme");
  });

  test("holds for the settings of a prefab: on its tab, in what the button beside a color opens, and on a copy that was given some", async ({ page }) => {
    test.slow();
    await makeCard(page);

    for (const colorScheme of ["dark", "light"] as const) {
      await page.emulateMedia({ colorScheme });
      await expectAccessible(page, `the settings of a prefab in the ${colorScheme} look`);
    }

    await settingsSection(page).getByRole("button", { name: "More of Accent" }).click();
    await expectAccessible(page, "what is done with a setting");
    await page.getByRole("menuitem", { name: "Rename" }).click();
    await expect(page.getByRole("textbox", { name: "Name of the setting" })).toBeFocused();
    await expectAccessible(page, "the name of a setting as it is typed");
    await page.keyboard.press("Escape");
    expect(await findSmall(page)).toEqual([]);

    await layer(page, "Price").click();
    for (const [button, screen] of [["Text", "a text that can be a setting"], ["Accent", "a color that is one"]] as const) {
      await settingButton(page, button).click();
      await expect(page.getByRole("dialog")).toBeVisible();

      for (const colorScheme of ["dark", "light"] as const) {
        await page.emulateMedia({ colorScheme });
        await expectAccessible(page, `${screen} in the ${colorScheme} look`);
      }

      expect(await findSmall(page)).toEqual([]);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toBeHidden();
    }

    // The blue that says that something is a setting already is gone in a contrast theme, where its ground says it.
    const readGround = async (button: string): Promise<string> => settingButton(page, button).evaluate(element => element.ownerDocument.defaultView!.getComputedStyle(element).backgroundColor);

    await page.emulateMedia({ forcedColors: "active" });
    await expectAccessible(page, "a text that can be a setting and a color that is one in a contrast theme");
    expect(await readGround("Accent")).not.toBe(await readGround("Text"));
    await page.emulateMedia({ forcedColors: "none" });

    await waitUntilSaved(page);
    await tab(page, "Untitled").click();
    await groupRow(page, "Card").click();
    await givenField(page, "Name").fill("Rifle");

    for (const colorScheme of ["dark", "light"] as const) {
      await page.emulateMedia({ colorScheme });
      await expectAccessible(page, `a copy with a text of its own in the ${colorScheme} look`);
    }

    expect(await findSmall(page)).toEqual([]);
    await page.emulateMedia({ forcedColors: "active" });
    await expectAccessible(page, "a copy with a text of its own in a contrast theme");

    // Each setting is one stop with the keys, and the button that puts it back is there where there is something to put back.
    await givenField(page, "Name").focus();

    const stops: Array<string | null> = [];

    for (let stop = 0; stop < 4; stop++) {
      await page.keyboard.press("Tab");
      stops.push(await page.evaluate("document.activeElement.getAttribute('aria-label')"));
    }

    expect(stops).toEqual(["Put back Name", "Pick a color for Accent", "Accent", "Stock"]);
  });

  test("holds for what comes ready-made: its picker, what is set on a ring and on a bar, and a part that was changed by hand", async ({ page }) => {
    test.slow();
    await pick(page, "radial");
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Own", exact: true }).click();
    await expect(property(page, "Own text")).toBeVisible();

    for (const colorScheme of ["dark", "light"] as const) {
      await page.emulateMedia({ colorScheme });
      await expectAccessible(page, `a ring in the ${colorScheme} look`);
    }

    expect(await findSmall(page)).toEqual([]);
    await page.emulateMedia({ forcedColors: "active" });
    await expectAccessible(page, "a ring in a contrast theme");
    await page.emulateMedia({ forcedColors: "none", colorScheme: "dark" });

    // Every row is reached with the Tab key, one after the other.
    await property(page, "Full").focus();

    const stops: Array<string | null> = [];

    for (let stop = 0; stop < 5; stop++) {
      await page.keyboard.press("Tab");
      stops.push(await page.evaluate("document.activeElement.getAttribute('aria-label')"));
    }

    expect(stops).toEqual(["Dots", "Thickness", "Pick the color", "Color", "Pick the background"]);

    await pick(page, "progress bar");
    await page.keyboard.press("Enter");
    await page.evaluate(`{
      const { change, select } = window.__SATD__.document.getState();

      change("Edit", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.name === "bar_fill" ? { ...textdraw, outline: 2 } : textdraw) }));
      select(["bar_fill"]);
    }`);
    await expect(page.getByRole("list", { name: "Changed by hand" })).toBeVisible();
    await expectAccessible(page, "a part of a bar that was changed by hand");
    await groupRow(page, "Progress bar").click();
    await expect(page.getByRole("button", { name: "Across" })).toBeVisible();
    await expectAccessible(page, "a bar with a part that was changed by hand");
    expect(await findSmall(page)).toEqual([]);
  });

  test("holds for the preview, in both looks, with where each thing reacts and with nothing to click", async ({ page }) => {
    await setTextDraws(page, KINDS.map(textdraw => ({ ...textdraw, selectable: true })));

    for (const colorScheme of ["dark", "light"] as const) {
      await page.emulateMedia({ colorScheme });
      await page.keyboard.press("ControlOrMeta+Enter");

      const preview = page.getByRole("dialog", { name: "Preview" });

      await preview.getByRole("button", { name: /^Logo/ }).press("Enter");
      await expect(preview.getByText("OnPlayerClickTextDraw(playerid, Text:Logo)")).toBeVisible();
      await expectAccessible(page, `the preview, ${colorScheme}`);
      expect(await findSmall(page)).toEqual([]);

      await preview.getByRole("switch", { name: "Click areas" }).click();
      await preview.getByRole("button", { name: "Pick the hover color" }).click();
      await expect(page.getByRole("dialog", { name: "Hover color" }).getByRole("slider", { name: "Hue" })).toBeVisible();
      await expectAccessible(page, `the preview with its rectangles and the picker, ${colorScheme}`);
      await page.keyboard.press("Escape");
      await preview.getByRole("switch", { name: "Click areas" }).click();
      await page.keyboard.press("Escape");
      await expect(preview).toHaveCount(0);
    }

    await setTextDraws(page, []);
    await page.keyboard.press("ControlOrMeta+Enter");
    await expect(page.getByText(/^Nothing on this screen can be clicked/)).toBeVisible();
    await expectAccessible(page, "the preview with nothing to click");
  });

  test("has everything that is pressed at least 24 pixels wide and tall", async ({ page }) => {
    await setTextDraws(page, KINDS);
    await layer(page, "Title").click();
    expect(await findSmall(page)).toEqual([]);

    await pickFromMenu(page, /^Export to Pawn/, "Export");
    await expect(page.getByRole("dialog", { name: "Export to Pawn" })).toBeVisible();
    expect(await findSmall(page)).toEqual([]);
    await page.keyboard.press("Escape");

    const dialog = await openSettings(page);

    for (const name of ["Shortcuts", "Canvas", "Editor", "Game files", "About"]) {
      await dialog.getByRole("tab", { name }).click();
      await expect(dialog.getByRole("tabpanel", { name })).toBeVisible();
      expect(await findSmall(page), name).toEqual([]);
    }
  });

  test("holds for every menu, from the bars, the canvas and the layers", async ({ page }) => {
    await addTextDraw(page);

    for (const name of ["File", "Edit", "View", "Export", "HUD", /^Target screen/, "Zoom menu"]) {
      await page.getByRole("button", typeof name === "string" ? { name, exact: true } : { name }).click();
      await expect(page.getByRole("menu")).toBeVisible();
      await page.keyboard.press("ArrowDown");
      await expectAccessible(page, `the menu ${name}`);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("menu")).toBeHidden();
    }

    await page.getByRole("banner").getByRole("button", { name: "View", exact: true }).click();
    await page.getByRole("menuitem", { name: "HUD" }).press("ArrowRight");
    await expect(page.getByRole("menuitemcheckbox", { name: "Wanted stars" })).toBeVisible();
    await expectAccessible(page, "the menu of the HUD");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    // The menu gives the focus back a frame after it closes, which is not to be to what is gone to next.
    await expect(page.getByRole("banner").getByRole("button", { name: "View", exact: true })).toBeFocused();

    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("Shift+F10");
    await page.getByRole("menuitem", { name: "Align" }).press("ArrowRight");
    await expect(page.getByRole("menuitem", { name: "Align left" })).toBeVisible();
    await expectAccessible(page, "the menu of the canvas, with a menu of its own");
  });

  test("holds for what opens beside a field, and for a name, a number and a color that are wrong", async ({ page }) => {
    await setTextDraws(page, KINDS);
    await layer(page, "Title").click();

    const panel = page.getByRole("complementary", { name: "Properties" });

    await panel.getByRole("button", { name: "Pick the color", exact: true }).click();
    await expect(page.getByRole("slider", { name: "Hue" })).toBeVisible();
    await expectAccessible(page, "the picker of colors");
    await page.keyboard.press("Escape");

    await panel.getByRole("combobox", { name: "Font" }).click();
    await expect(page.getByRole("listbox", { name: "Font" }).or(page.getByRole("option", { name: "4 · Sprite" })).first()).toBeVisible();
    await expectAccessible(page, "a list of choices");
    await page.keyboard.press("Escape");

    for (const [name, wrong] of [["Name", "1 2"], ["Position X", "wide"], ["Color", "red"]] as const) {
      await property(page, name).fill(wrong);
      await property(page, name).press("Enter");
      await expect(page.getByRole("alert")).toBeVisible();
      await expectAccessible(page, `a wrong ${name}`);
      await property(page, name).press("Escape");
    }

    await layer(page, "Title").click();
    await page.keyboard.press("F2");
    await page.keyboard.type("Panel");
    await expect(page.getByRole("alert")).toBeVisible();
    await expectAccessible(page, "a layer being renamed to a name that is taken");
    await page.keyboard.press("Escape");

    await layer(page, "Car").click();
    await panel.getByRole("button", { name: "Pick vehicle color 1" }).click();
    await expect(page.getByRole("listbox", { name: "Vehicle color 1" })).toBeVisible();
    await expectAccessible(page, "the palette of vehicle colors");
  });

  test("holds for the palettes: their section with and without any, its menus, the page of a color with a name that is wrong, and the picker that has them, in both looks and in a contrast theme", async ({ page }) => {
    test.slow();
    await setTextDraws(page, KINDS);

    const section = page.getByRole("region", { name: "Palettes" });

    await expectAccessible(page, "the section of the palettes with none");
    await followGold(page);

    for (const colors of [{ colorScheme: "dark" }, { colorScheme: "light" }, { colorScheme: "dark", forcedColors: "active" }] as const) {
      const look = Object.values(colors).join(", ");

      await page.emulateMedia({ forcedColors: "none", ...colors });
      await expectAccessible(page, `the section of the palettes, ${look}`);
      await page.evaluate("window.__SATD__.palette.getState().put('shop', { id: 'shop', name: 'Los Santos', colors: [{ id: 'gold', name: 'gold', color: 0xFF0000FF }] })");
      await expect(page.getByRole("note", { name: "Palettes with other colors" })).toBeVisible();
      await expectAccessible(page, `a project with other colors than the browser, ${look}`);
      await section.getByRole("button", { name: "Use those" }).click();
      await expect(page.getByRole("note", { name: "Palettes with other colors" })).toHaveCount(0);
      await page.evaluate("window.__SATD__.document.getState().undo()");
      await page.evaluate("window.__SATD__.palette.getState().put('shop', window.__SATD__.document.getState().history.present.state.palettes[0])");
      await section.getByRole("button", { name: /^Los Santos, / }).click();
      await section.getByRole("button", { name: "More of Los Santos" }).click();
      await expect(page.getByRole("menuitem", { name: "Rename" })).toBeVisible();
      await expectAccessible(page, `the menu of a palette, ${look}`);
      await page.keyboard.press("Escape");
      await section.getByRole("button", { name: "New palette" }).click();
      await expect(page.getByRole("menuitem", { name: "Empty palette" })).toBeVisible();
      await expectAccessible(page, `the ways to make a palette, ${look}`);
      await page.keyboard.press("Escape");
      await section.getByRole("button", { name: /^gold/ }).click();
      await page.getByRole("textbox", { name: "Name of the color" }).fill("ink");
      await expect(page.getByRole("alert")).toBeVisible();
      await expectAccessible(page, `the page of a color with a name that is taken, ${look}`);
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await section.getByRole("button", { name: /^Los Santos, / }).click();

      await layer(page, "Title").click();
      await page.getByRole("button", { name: "Pick the color", exact: true }).click();
      await expect(page.getByRole("toolbar", { name: "Los Santos" })).toBeVisible();
      await expectAccessible(page, `the picker of a color that follows one of a palette, ${look}`);
      await page.getByRole("button", { name: "Let go of gold, and keep the color" }).click();
      await expectAccessible(page, `the picker of a color that is free, with palettes, ${look}`);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await page.evaluate("window.__SATD__.document.getState().undo(); window.__SATD__.document.getState().select([])");
    }
  });

  test("holds for the numbers of a grid, with one a server does not hold, and for the magnifier of the color picker, in both looks and in a contrast theme", async ({ page }) => {
    await setTextDraws(page, KINDS);

    for (const colors of [{ colorScheme: "dark" }, { colorScheme: "light" }, { colorScheme: "dark", forcedColors: "active" }] as const) {
      const look = Object.values(colors).join(", ");

      await page.emulateMedia({ forcedColors: "none", ...colors });
      await layer(page, "Logo").click();
      await page.keyboard.press("ControlOrMeta+Shift+d");

      const grid = page.getByRole("dialog", { name: "Repeat in a grid" });

      await expect(grid.getByRole("spinbutton", { name: "Columns" })).toBeFocused();
      await expectAccessible(page, `the numbers of a grid, ${look}`);
      expect(await findSmall(page)).toEqual([]);
      await page.keyboard.type("2000");
      await page.keyboard.press("Enter");
      await expect(grid.getByRole("status")).toContainText("A server holds 2048.");
      await expectAccessible(page, `a grid that is too much, ${look}`);
      await page.keyboard.press("Escape");
      await expect(grid).toHaveCount(0);

      await page.getByRole("application", { name: "Canvas" }).focus();
      await page.keyboard.press("i");
      await page.keyboard.press("ArrowRight");
      await expect(page.locator("[data-slot=color-lens]")).toBeVisible();
      await expectAccessible(page, `the magnifier, ${look}`);
      await page.keyboard.press("Escape");
    }
  });

  test("holds for a text that is typed on the canvas, with what the status bar says of a code and of a mistake, in both looks", async ({ page }) => {
    for (const colorScheme of ["dark", "light"] as const) {
      await page.emulateMedia({ colorScheme });
      await setTextDraws(page, [createTextDraw({ id: "Title", name: "Title", text: "Hello ~r~world", position: { x: 100, y: 100 } })]);
      await layer(page, "Title").click();
      await page.getByRole("application", { name: "Canvas" }).focus();
      await page.keyboard.press("Enter");

      const words = page.locator("[data-slot=typing-status]");

      await expect(canvasText(page)).toBeFocused();
      await expect(canvasText(page)).toHaveAccessibleDescription("Enter for a new line, Escape when you are done");
      await expect(words).toContainText("Type the text.");
      await expectAccessible(page, `a text that is typed, ${colorScheme}`);

      await page.keyboard.press("ArrowLeft");
      await page.keyboard.type("~g~");
      await expect(words).toContainText("~g~ makes what comes after it green.");
      await expectAccessible(page, `a code, ${colorScheme}`);

      await page.keyboard.type("50% ~off ");
      await expect(words).toContainText("A ~ begins a code and needs another to end it.");
      await expectAccessible(page, `a mistake, ${colorScheme}`);
      await page.keyboard.press("Escape");
      await expect(words).toHaveCount(0);
    }
  });

  test("holds for the dots that color the selected words, over the canvas and beside the field of the text, in both looks", async ({ page }) => {
    for (const colorScheme of ["dark", "light"] as const) {
      await page.emulateMedia({ colorScheme });
      await setTextDraws(page, [createTextDraw({ id: "Title", name: "Title", text: "Hello ~r~world ~g~now", color: 0xF2C14EFF, position: { x: 100, y: 100 } })]);
      await layer(page, "Title").click();
      await page.getByRole("application", { name: "Canvas" }).focus();
      await page.keyboard.press("Enter");

      const row = page.getByRole("toolbar", { name: "Color of the selected words" });

      await expect(row).toBeVisible();
      await expectAccessible(page, `the dots over the words, ${colorScheme}`);

      // Only the first letters, for what comes after them to turn to another color.
      await page.keyboard.press("PageUp");
      await page.keyboard.press("Shift+ArrowRight");
      await expect(row).toHaveAccessibleDescription(/^The rest turns yellow/);
      await expectAccessible(page, `the dots with what the rest turns to, ${colorScheme}`);

      await page.keyboard.press("PageDown");
      await page.keyboard.press("Shift+ArrowLeft");
      await expect(row.getByRole("button", { name: /^The text's own color, which/ })).toBeVisible();
      await expectAccessible(page, `the dots with no way back to the color of the text, ${colorScheme}`);
      await page.keyboard.press("Escape");

      await property(page, "Text").click();
      await page.keyboard.press("ControlOrMeta+a");
      await expect(row).toBeVisible();
      await expectAccessible(page, `the dots beside the field of the text, ${colorScheme}`);
      await page.keyboard.press("Escape");
    }
  });

  test("holds for the text and the Pawn code beside the canvas", async ({ page }) => {
    await setTextDraws(page, KINDS);
    await openText(page);
    await layer(page, "Title").click();
    await expectAccessible(page, "the text");

    await codeField(page, "Text of the document").focus();
    await page.keyboard.press("ControlOrMeta+f");
    await expectAccessible(page, "the search in the text");
    await page.keyboard.press("Escape");
    await page.keyboard.press("ControlOrMeta+End");
    await page.keyboard.type("oops {\n");
    await expect(page.getByRole("list", { name: "Problems" }).or(page.getByRole("button", { name: /problem/ })).first()).toBeVisible();
    await expectAccessible(page, "a problem of the text");

    await openPawn(page);
    await expectAccessible(page, "the Pawn code");
    await page.getByRole("button", { name: "Options of the code" }).click();
    await expect(page.getByRole("dialog", { name: "Options of the code" })).toBeVisible();
    await expectAccessible(page, "the options of the Pawn code");
  });

  test("holds for every section of the settings, for a shortcut that is taken and for one being recorded", async ({ page }) => {
    const dialog = await openSettings(page);

    for (const name of ["Shortcuts", "Canvas", "Editor", "Game files", "About"]) {
      await dialog.getByRole("tab", { name }).click();
      await expect(dialog.getByRole("tabpanel", { name })).toBeVisible();
      await expectAccessible(page, `the settings, ${name}`);
    }

    await dialog.getByRole("tab", { name: "Shortcuts" }).click();
    await dialog.getByRole("button", { name: "Add a shortcut to Duplicate" }).click();
    await page.keyboard.press("t");
    await expect(dialog.getByRole("button", { name: /^Take over T / }).first()).toBeVisible();
    await expectAccessible(page, "a shortcut that is taken");
  });

  test("holds for the dialogs, the questions and the toasts", async ({ page }) => {
    await setTextDraws(page, KINDS);

    await pickFromMenu(page, /^Export to Pawn/, "Export");
    await expect(codeField(page.getByRole("dialog", { name: "Export to Pawn" }), "Exported code")).toBeVisible();
    await page.getByRole("dialog", { name: "Export to Pawn" }).getByRole("button", { name: "More" }).click();
    await expectAccessible(page, "the export to Pawn");
    await page.keyboard.press("Escape");

    await pickFromMenu(page, /^Import from Pawn/);
    await codeField(page).fill("new Text:Logo;\nLogo = TextDrawCreate(1.0, 2.0, \"a\");\nTextDrawFont(Logo, 9);\nTextDrawFont(Other, 2);");
    await expect(page.getByRole("list", { name: "TextDraws that were found" })).toBeVisible();
    await expectAccessible(page, "the import from Pawn");
    await codeField(page).fill(Array.from({ length: 6 }, (_, index) => `#define COLOR_${"ABCDEF"[index]} 0x10203040\nt${index} = TextDrawCreate(1.0, 2.0, "a");\nTextDrawColor(t${index}, COLOR_${"ABCDEF"[index]});\n`).join(""));
    await expect(page.getByRole("region", { name: "Named colors" })).toBeVisible();
    await expectAccessible(page, "the import from Pawn, with colors the code has a name for");
    expect(await findSmall(page)).toEqual([]);
    await page.keyboard.press("Escape");

    await pickFromMenu(page, /^Export as a picture/, "Export");
    await expect(page.getByRole("dialog", { name: "Export as a picture" })).toBeVisible();
    await expectAccessible(page, "the export as a picture, without the game");
    await page.keyboard.press("Escape");

    await page.evaluate("window.__SATD__.document.getState().select([])");
    await page.getByRole("button", { name: "Manage custom models" }).click();
    await expect(page.getByRole("dialog", { name: "Custom models" })).toBeVisible();
    await expectAccessible(page, "the custom models");
    await page.keyboard.press("Escape");

    await pickFromMenu(page, "Delete project");
    await expect(page.getByRole("alertdialog")).toBeVisible();
    await expectAccessible(page, "a question");
    await page.keyboard.press("Escape");

    await pickFromMenu(page, "Duplicate project");
    await expect(toast(page, /^Duplicated/)).toBeVisible();
    await expectAccessible(page, "a toast");
  });

  test("holds for the reminder that a tip can be left, in both looks and in a narrow window, where the keyboard gets to it as to any toast", async ({ page }) => {
    test.slow();

    const reminded = reminder(page);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await addTextDraw(page, "Box");
    await haveUsed(page);
    await Promise.all([page.waitForEvent("download"), command(page, "download as pawn", /^Download as Pawn/)]);
    await expect(reminded).toBeVisible({ timeout: 20_000 });
    await expect(async () => {
      await page.keyboard.press("F6");
      await expect(page.getByRole("group", { name: "SATD is free. If it saves you time, you can leave a tip." })).toBeFocused({ timeout: 200 });
    }).toPass();

    for (const name of ["Leave a tip", "Don't remind me", "Dismiss"]) {
      await page.keyboard.press("Tab");
      await expect(reminded.getByRole("button", { name })).toBeFocused();
    }

    await expectAccessible(page, "the reminder of a tip");
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await page.setViewportSize({ width: 360, height: 640 });
    await expectAccessible(page, "the reminder of a tip in a narrow window, in the light look");
    await page.keyboard.press("Enter");
    await expect(reminded).toHaveCount(0);
  });

  test("holds for a window whose project another one has", async ({ page }) => {
    await addTextDraw(page);
    await renameDocument(page, "Speedometer");
    await waitUntilSaved(page);

    const other = await page.context().newPage();

    await other.emulateMedia({ reducedMotion: "reduce" });
    await other.goto("/");
    await expect(other.getByRole("alertdialog", { name: /is open in another window/ })).toBeVisible();
    await expectAccessible(other, "a project of another window");
  });

  test("holds for the tabs of several projects, with what each says, a name that is typed, the menu of a tab, and one that another window took", async ({ page }) => {
    await addTextDraw(page);
    await renameDocument(page, "Speedometer");
    await waitUntilSaved(page);
    await beginProject(page);
    await addTextDraw(page);
    await renameDocument(page, "Menu");
    await waitUntilSaved(page);
    await page.evaluate(`(() => {
      const { change, tabs } = window.__SATD__.tabs.getState();

      change(tabs[0].id, { work: null, isBehind: true });
    })()`);
    await expect(page.getByRole("tab", { name: "Speedometer, its file is behind" })).toBeVisible();
    await expectAccessible(page, "the tabs");

    await tab(page, "Menu").dblclick();
    await expect(page.getByRole("textbox", { name: "Project name" })).toBeFocused();
    await expectAccessible(page, "a name that is typed on a tab");
    await page.keyboard.press("Escape");

    await tab(page, "Menu").click({ button: "right" });
    await expect(page.getByRole("menuitem", { name: "Close all to the left" })).toBeVisible();
    await expectAccessible(page, "the menu of a tab");
    await page.keyboard.press("Escape");

    const other = await page.context().newPage();

    await other.goto("/");
    await other.getByRole("alertdialog", { name: /is open in another window/ }).getByRole("button", { name: "Go on here" }).click();
    await expect(page.getByRole("tab", { name: "Menu, open in another window" })).toBeVisible();
    await expectAccessible(page, "a tab another window took");
  });

  test("holds for what the game's files bring: the pickers of sprites and models, the model that is turned, and the export as a picture", async ({ page }) => {
    const game = await writeFolder(new Map([...buildGameFiles(), ...buildModelFiles()]));

    await playGame(page, game);
    await setTextDraws(page, KINDS);
    await layer(page, "Logo").click();
    await page.getByRole("button", { name: "Pick a sprite" }).click();
    await expect(page.getByRole("dialog", { name: "Pick a sprite" }).getByRole("searchbox")).toBeVisible();
    await expectAccessible(page, "the picker of sprites");
    await page.keyboard.press("Escape");

    await layer(page, "Car").click();
    await expect(page.getByRole("application", { name: /^Infernus/ })).toBeVisible();
    await expectAccessible(page, "a model that can be turned");
    await page.getByRole("button", { name: /^Pick a model/ }).click();
    await expect(page.getByRole("dialog", { name: "Pick a model" }).getByRole("searchbox")).toBeVisible();
    await expectAccessible(page, "the picker of models");
    await page.keyboard.press("Escape");

    await pickFromMenu(page, /^Export as a picture/, "Export");
    await expect(page.getByRole("dialog", { name: "Export as a picture" }).getByRole("button", { name: "Download" })).toBeEnabled();
    await expectAccessible(page, "the export as a picture");
    await page.keyboard.press("Escape");

    await openSettings(page, "Game files");
    await expectAccessible(page, "the game's files, once they were read");
    await removeFolder(game);
  });

  for (const colorScheme of ["dark", "light"] as const) {
    test(`holds in the command menu in the ${colorScheme} look, with its own colors and with those of a contrast theme`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce", colorScheme });
      await setTextDraws(page, KINDS);
      await layer(page, "Title").click();

      for (const forcedColors of ["none", "active"] as const) {
        await page.emulateMedia({ reducedMotion: "reduce", colorScheme, forcedColors });

        const color = (locator: Locator, name: "backgroundColor" | "color"): Promise<string> => locator.evaluate((element, style) => element.ownerDocument.defaultView!.getComputedStyle(element)[style], name);

        await openMenu(page);
        await expectAccessible(page, "the command menu with nothing typed");

        // The letters that are found, the shortcut of the row that is on and the switches are all seen.
        await page.keyboard.type("grid");
        await expect(activeRow(page)).toHaveAccessibleName(/^Grid, View/);
        await expectAccessible(page, "what the command menu found");

        const [snap, size] = [menuRow(page, /^Snap to the grid/), menuRow(page, /^Grid size/)];

        expect(await color(size.locator("mark"), "color")).not.toBe(await color(page.locator("[data-command-menu]"), "backgroundColor"));
        expect(await color(snap.locator("[data-slot=menu-switch]"), "backgroundColor")).not.toBe(await color(activeRow(page).locator("[data-slot=menu-switch]"), "backgroundColor"));
        expect(await color(snap.locator("[data-slot=menu-switch]"), "backgroundColor")).not.toBe(await color(page.locator("[data-command-menu]"), "backgroundColor"));

        await page.keyboard.press("ControlOrMeta+a");
        await page.keyboard.type("color");
        await page.keyboard.press("Enter");
        await page.keyboard.press("ArrowDown");
        await expectAccessible(page, "a level of the command menu whose values show");
        await page.keyboard.press("Escape");
        await page.keyboard.press("ControlOrMeta+a");
        await page.keyboard.type("select all");
        await expectAccessible(page, "what cannot be done now in the command menu");
        await page.keyboard.press("Escape");
      }
    });
  }

  test("holds with the colors of a contrast theme, where what is selected, on and gone to is still told apart", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active", colorScheme: "dark" });
    await setTextDraws(page, KINDS);
    await layer(page, "Title").click();

    const background = (locator: Locator): Promise<string> => locator.evaluate(element => element.ownerDocument.defaultView!.getComputedStyle(element).backgroundColor);
    const panel = page.getByRole("complementary", { name: "Properties" });

    expect(await background(layer(page, "Title"))).not.toBe(await background(layer(page, "Panel")));
    expect(await background(page.getByRole("tab", { name: "Layers" }))).not.toBe(await background(page.getByRole("tab", { name: /^Issues/ })));
    await panel.getByRole("switch", { name: "Players can click it" }).click();
    expect(await background(panel.getByRole("switch", { name: "Players can click it" }))).not.toBe(await background(panel.getByRole("switch", { name: "Use box" })));

    // A color that is content is still the color it is.
    await expect(panel.getByRole("button", { name: "Pick the color", exact: true }).locator("span")).toHaveCSS("background-color", "rgb(225, 225, 225)");

    // The number of the issues is read on the tab that is selected.
    await page.getByRole("tab", { name: /^Issues/ }).click();
    await expect(page.getByRole("tab", { name: /^Issues/ }).locator("span")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expectAccessible(page, "the issues in a contrast theme");
    await page.getByRole("tab", { name: "Layers" }).click();

    await page.keyboard.press("Tab");
    expect((await readStop(page))?.isFramed).toBe(true);
    // On to what shows no tooltip, whose colors axe does not read as the system draws them.
    await page.keyboard.press("Tab");
    await expect(page.locator("[data-slot=tooltip-content]")).toHaveCount(0);
    await expectAccessible(page, "the editor in a contrast theme");
  });

  test("holds in a window zoomed to four times its size, where nothing is lost or lies over something else", async ({ page }) => {
    await setTextDraws(page, KINDS);
    await page.getByRole("note", { name: "Outline view" }).getByRole("button", { name: "Dismiss" }).click();
    await page.setViewportSize({ width: 320, height: 256 });

    await page.getByRole("button", { name: "File", exact: true }).focus();

    // The bars scroll along with the keyboard, and the side panel lies over the canvas while it is in there. It has room for one of its halves.
    for (const [half, held] of [["properties", /^input Name|^combobox/], ["layers", /^tree Layers/]] as const) {
      if (await page.getByRole("button", { name: `Toggle ${half} panel` }).getAttribute("aria-expanded") === "false") {
        await page.getByRole("button", { name: `Toggle ${half} panel` }).press("Enter");
        await page.getByRole("button", { name: "File", exact: true }).focus();
      }

      const stops = await walk(page);

      expect(stops.filter(stop => !stop.isInView).map(stop => stop.name)).toEqual([]);
      expect(stops.map(stop => stop.name)).toEqual(expect.arrayContaining([expect.stringMatching(/^button Settings/), expect.stringMatching(/^application Canvas/), expect.stringMatching(held)]));
    }

    await page.getByRole("button", { name: "Toggle properties panel" }).press("Enter");

    // What opens beside a field stays in the window, over the field where there is no room beside it.
    await page.evaluate("window.__SATD__.document.getState().select(['Car'])");

    for (const [name, opened] of [["Pick the tint of the model", "Tint of the model"], ["Pick vehicle color 1", "Vehicle color 1"]] as const) {
      await page.getByRole("button", { name, exact: true }).press("Enter");

      const { x, y, width, height } = (await page.getByRole("dialog", { name: opened }).boundingBox())!;

      expect([x >= 0, y >= 0, x + width <= 320, y + height <= 256], opened).toEqual([true, true, true, true]);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: opened })).toBeHidden();
    }

    const dialog = await openSettings(page);

    for (const name of ["Shortcuts", "Canvas", "Editor", "Game files", "About"]) {
      await dialog.getByRole("tab", { name }).press("Enter");
      await expect(dialog.getByRole("tabpanel", { name })).toBeVisible();
      expect(await readOverflow(dialog), name).toEqual({ sideways: 0, isInWindow: true });
    }

    await page.keyboard.press("Escape");

    for (const [shortcut, name] of [["ControlOrMeta+e", "Export to Pawn"], ["ControlOrMeta+i", "Import from Pawn"], ["ControlOrMeta+Shift+e", "Export as a picture"]] as const) {
      await page.keyboard.press(shortcut);
      await expect(page.getByRole("dialog", { name })).toBeVisible();
      expect(await readOverflow(page.getByRole("dialog", { name })), name).toEqual({ sideways: 0, isInWindow: true });
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name })).toBeHidden();
    }
  });

  for (const [width, height] of [[1024, 700], [720, 450]] as const) {
    test(`keeps a toast off the dialog under it in a window of ${width} by ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });

      const dialog = await openSettings(page, "Canvas");

      await dialog.getByRole("button", { name: "Reset settings" }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: /^Reset/ }).click();
      await expect(toast(page, "Settings reset")).toBeVisible();

      const [under, over] = [(await dialog.boundingBox())!, (await toast(page, "Settings reset").boundingBox())!];

      expect(over.y).toBeGreaterThanOrEqual(under.y + under.height);
      expect(over.y + over.height).toBeLessThanOrEqual(height);
    });
  }
});

test.describe("the first use, for everybody", () => {
  test.use({ storageState: NEVER_VISITED });

  test("holds for what is asked, in both looks, with everything that is pressed at least 24 pixels wide and tall", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });

    const dialog = await visitFirst(page);

    await expectAccessible(page, "the setup");
    expect(await findSmall(page)).toEqual([]);
    await goToStep(page, "Game");
    await expectAccessible(page, "the game's screen in the setup");
    expect(await findSmall(page)).toEqual([]);
    await dialog.getByRole("button", { name: "Color", exact: true }).click();
    await expect(page.getByRole("slider", { name: "Hue" })).toBeVisible();
    await expectAccessible(page, "the color of the background in the setup");
    await page.keyboard.press("Escape");
    await goToStep(page, "Editor");
    await dialog.getByRole("button", { name: "Light" }).click();
    await expectAccessible(page, "the setup in the light look");
    await goToStep(page, "Game");
    await dialog.getByRole("switch", { name: "HUD" }).click();
    await expectAccessible(page, "the game's screen in the light look");
    await goToStep(page, "Assets");
    await expectAccessible(page, "the game's files in the light look");
    expect(await findSmall(page)).toEqual([]);
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await page.evaluate("window.__SATD__.settings.getState().setEditor({ theme: 'auto' }); window.__SATD__.game.getState().fail('Nothing was found there.')");
    await expect(dialog.getByRole("alert")).toBeVisible();
    await expectAccessible(page, "the game's files after a folder that was not right");
    await page.evaluate("window.__SATD__.game.getState().begin(); window.__SATD__.game.getState().advance({ done: 1, total: 5, path: 'data/fonts.dat' })");
    await expectAccessible(page, "the game's files as they are read");
  });

  test("holds for every card of the tour that follows, in both looks", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });

    const dialog = await visitFirst(page);

    await goToStep(page, "Assets");
    await dialog.getByRole("button", { name: "Later" }).click();
    await beginEmpty(page);

    const card = page.locator("[data-area=tour]");

    for (let step = 1; step <= 5; step++) {
      await expect(card).toContainText(`${step} of 5`);
      await page.emulateMedia({ colorScheme: step % 2 === 0 ? "light" : "dark", reducedMotion: "reduce" });
      await expectAccessible(page, `card ${step} of the tour`);
      expect(await findSmall(page)).toEqual([]);
      await card.getByRole("button", { name: /^(?:Next|Done)$/ }).click();
    }
  });

  for (const [width, height] of [[390, 844], [844, 390], [320, 256]] as const) {
    test(`fits in a window of ${width} by ${height}, with every way out of it in view`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width, height });

      const dialog = await visitFirst(page);

      expect(await readOverflow(dialog)).toEqual({ sideways: 0, isInWindow: true });
      await expect(dialog.getByRole("button", { name: "Skip" })).toBeInViewport({ ratio: 1 });
      await expect(dialog.getByRole("button", { name: "Next" })).toBeInViewport({ ratio: 1 });
      expect((await walk(page)).filter(stop => !stop.isInView).map(stop => stop.name)).toEqual([]);
      await expectAccessible(page, `the setup in a window of ${width} by ${height}`);

      await dialog.getByRole("button", { name: "Next" }).click();
      expect(await readOverflow(dialog)).toEqual({ sideways: 0, isInWindow: true });
      expect((await walk(page)).filter(stop => !stop.isInView).map(stop => stop.name)).toEqual([]);
      await expectAccessible(page, `the game's screen in a window of ${width} by ${height}`);

      await dialog.getByRole("button", { name: "Next" }).click();
      expect(await readOverflow(dialog)).toEqual({ sideways: 0, isInWindow: true });
      await expect(dialog.getByRole("button", { name: "Later" })).toBeInViewport({ ratio: 1 });
      expect((await walk(page)).filter(stop => !stop.isInView).map(stop => stop.name)).toEqual([]);
    });
  }
});
