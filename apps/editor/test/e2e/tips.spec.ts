import type { IShortcut } from "@satd/keymap";

import { Buffer } from "node:buffer";

import { expect, test } from "@playwright/test";
import { createTextDraw, EFont } from "@satd/model";

import { SCENES } from "../../src/core/consts/scene.const.ts";
import { buildDictionary, buildGameFiles, buildSprite } from "../../src/test/game.ts";
import { buildModel, buildModelFiles } from "../../src/test/models.ts";
import { layer, setTextDraws, tool } from "./helpers/document.helper.ts";
import { playGame, removeFolder, writeFolder } from "./helpers/game.helper.ts";
import { groupRow } from "./helpers/group.helper.ts";
import { pullGuide } from "./helpers/guide.helper.ts";
import { openMenu } from "./helpers/menu.helper.ts";
import { followGold } from "./helpers/palette.helper.ts";
import { pick } from "./helpers/piece.helper.ts";
import { prefabSection, sayText } from "./helpers/prefab.helper.ts";
import { closeSettings, openEditor, openSettings, pickFromMenu, tab, toast, waitUntilSaved } from "./helpers/project.helper.ts";
import { givenField, makeCard, settingButton } from "./helpers/setting.helper.ts";
import { checkTips } from "./helpers/tip.helper.ts";
import { goToStep } from "./helpers/visit.helper.ts";



/*
 * The owner's rule for every button of the editor: one that shows an icon alone says what it does in a tooltip, with its shortcut if it has one.
 * These tests open everything there is and point at every such button in it. What is new to the editor has its place here.
 */

const TEXTDRAWS = [
  createTextDraw({ id: "Title", name: "Title", text: "Hello ~n~world", selectable: true, position: { x: 100, y: 100 } }),
  createTextDraw({ id: "Panel", name: "Panel", text: "_", useBox: true, boxColor: 0x736FEEFF, letterSize: { x: 0, y: 5 }, position: { x: 100, y: 200 }, textSize: { x: 300, y: 0 } }),
  createTextDraw({ id: "Logo", name: "Logo", font: EFont.SPRITE, text: "LD_TEST:chit", position: { x: 400, y: 100 }, textSize: { x: 64, y: 64 } }),
  createTextDraw({ id: "Car", name: "Car", font: EFont.PREVIEW, text: "_", position: { x: 400, y: 200 }, textSize: { x: 96, y: 96 }, preview: { model: 411, vehicleColors: [3, 1] } }),
  createTextDraw({ id: "Long", name: "Long", text: "~r~".padEnd(900, "x"), position: { x: 10, y: 10 } }),
];

/**
 * @description
 * Make a shortcut out of a key, held with Alt and Shift or alone
 *
 * @param key - The key
 * @param isHeld - Whether Alt and Shift are held
 * @returns The shortcut
 */
function toShortcut(key: string, isHeld: boolean = false): IShortcut {
  return { mod: false, alt: isHeld, shift: isHeld, key };
}

/**
 * @description
 * Shortcuts the user gave: another one to commands that have one, and one to some that have none
 */
const SHORTCUTS: Readonly<Record<string, ReadonlyArray<IShortcut>>> = {
  "tool.hand": [toShortcut("q")],
  "edit.undo": [toShortcut("f8")],
  "file.settings": [toShortcut("f9")],
  "file.copy-as-text": [toShortcut("c", true)],
  "file.save-as-text": [toShortcut("x", true)],
  "view.preview": [toShortcut("f7")],
};

/**
 * @description
 * A script with a line that is not read, so that something is said of it
 */
const SCRIPT = "new Text:Found;\nFound = TextDrawCreate(10.0, 20.0, \"Found\");\nTextDrawFont(Found, Unknown());";

/**
 * @description
 * The two files of a custom model
 */
const CHAIR = [
  { name: "chair.dff", mimeType: "", buffer: Buffer.from(buildModel({ texture: "logo", size: [1, 1, 1], colors: [[255, 255, 255, 255], [220, 220, 220, 255], [180, 180, 180, 255]] })) },
  { name: "chair.txd", mimeType: "", buffer: Buffer.from(buildDictionary([buildSprite("logo", 32, [20, 160, 220, 255], [10, 60, 110, 255])])) },
];

test.describe("every button that shows an icon alone", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openEditor(page);
    await page.evaluate(`window.__SATD__.settings.getState().setShortcuts(${JSON.stringify(SHORTCUTS)})`);
    await setTextDraws(page, TEXTDRAWS);
  });

  test("says what it does in a tooltip, with the shortcut the user gave it, in the bars, the toolbox, the panels and the pickers", async ({ page }) => {
    test.slow();

    const tips = await checkTips(page);

    await tips.look("the editor");
    expect(tips.list()).toEqual(expect.arrayContaining(["Undo", "Leave a tip", "Settings", "Hand", "Zoom", "Color picker", "Sprite", "New project", "Zoom menu", "lock", "hide", "hide-scope", "issues", "the cross of a tab", "Dismiss"]));

    for (const name of ["Sprite", "Model"] as const) {
      await tool(page, name).click();
      await expect(page.locator("[data-slot=tool-picker] input")).toBeFocused();
      await page.keyboard.type("a");
      await tips.look(`what picks a ${name.toLowerCase()} beside the toolbox`);
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
      await page.keyboard.press("v");
    }

    for (const [name, pickers] of [["Title", ["Pick the color"]], ["Panel", ["Pick the box color"]], ["Logo", ["Pick the tint"]], ["Car", ["Pick vehicle color 1"]]] as const) {
      await layer(page, name).click();
      await tips.look(`the properties of ${name}`);

      for (const picker of pickers) {
        await page.getByRole("button", { name: picker, exact: true }).click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await tips.look(`what ${picker} opens`);
        await page.keyboard.press("Escape");
        await expect(page.getByRole("dialog")).toHaveCount(0);
      }
    }

    await layer(page, "Title").click();
    await page.getByRole("textbox", { name: "Text", exact: true }).click();
    await page.keyboard.press("ControlOrMeta+a");
    await expect(page.getByRole("toolbar", { name: "Color of the selected words" })).toBeVisible();
    await tips.look("the dots that color the selected words");
    expect(tips.list()).toEqual(expect.arrayContaining(["The text's own color", "Red", "Green", "Blue", "Yellow", "Purple", "White", "Black"]));
    await page.keyboard.press("Escape");

    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("ControlOrMeta+Alt+k");
    await expect(prefabSection(page)).toBeVisible();
    await sayText(page, "Title", "Mine");
    await tips.look("the properties of a copy of a prefab");
    await tool(page, "Prefab").click();
    await expect(page.locator("[data-slot=tool-picker] input")).toBeFocused();
    await page.keyboard.type("p");
    await tips.look("what picks a prefab beside the toolbox");
    expect(tips.list()).toEqual(expect.arrayContaining(["Prefab", "Put back Title: text", expect.stringMatching(/^More of Prefab/)]));
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await page.keyboard.press("v");
    await page.evaluate("window.__SATD__.document.getState().undo(); window.__SATD__.document.getState().undo()");

    await pick(page, "progress bar");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Progress bar" })).toBeVisible();
    await tips.look("the properties of a bar that comes ready-made");
    expect(tips.list()).toEqual(expect.arrayContaining(["Across", "Up"]));
    await page.keyboard.press("ControlOrMeta+z");
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("Escape");

    await pullGuide(page, "left", { x: 360, y: 60 });
    await expect(page.locator("[data-slot=guide-head]")).toBeVisible();
    await tips.look("the properties of a guide");
    await page.getByRole("tab", { name: /^Issues/ }).click();
    await tips.look("the issues");
    await page.getByRole("tab", { name: "Layers" }).click();
    await page.getByRole("application", { name: "Canvas" }).focus();

    await page.keyboard.press("ControlOrMeta+a");
    await expect(page.getByRole("button", { name: "Align left" })).toBeVisible();
    await tips.look("the properties of several");

    await page.getByRole("searchbox", { name: "Find a layer" }).fill("t");
    await tips.look("the search of the layers");

    await page.getByRole("button", { name: "Code", exact: true }).click();
    await expect(page.locator(".cm-swatch").first()).toBeVisible();
    await tips.look("the text");
    await page.getByRole("tab", { name: "Pawn" }).click();
    await expect(page.getByRole("textbox", { name: "Exported code" })).toBeVisible();
    await tips.look("the Pawn code");

    // In a narrow window more of the buttons are icons.
    await page.getByRole("button", { name: "Code", exact: true }).click();
    await page.setViewportSize({ width: 400, height: 800 });
    await tips.look("a narrow window");
    expect(tips.list()).toEqual(expect.arrayContaining([expect.stringMatching(/^Search or do anything/), "Preview", "Code", expect.stringMatching(/^Target screen/)]));
  });

  test("says what it does where each copy of a prefab can have its own of something, and on a copy that has", async ({ page }) => {
    test.slow();
    await makeCard(page);

    const tips = await checkTips(page);

    await tips.look("the settings of a prefab on its tab");
    await layer(page, "Title").click();
    await expect(settingButton(page, "Name")).toBeVisible();
    await tips.look("a text of a prefab");
    await settingButton(page, "Name").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await tips.look("a text each copy can have its own of");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await groupRow(page, "Progress bar").click();
    await expect(settingButton(page, "Stock")).toBeVisible();
    await tips.look("a bar in a prefab");

    await waitUntilSaved(page);
    await tab(page, "Untitled").click();
    await groupRow(page, "Card").click();
    await givenField(page, "Name").fill("Rifle");
    await tips.look("a copy that was given a text of its own");
    expect(tips.list()).toEqual(expect.arrayContaining(["More of Accent", "Each copy can have its own text: Name", "Let each copy have its own color: Color", "Let go of Name, and keep the text", "Put back Name"]));
  });

  test("does so where there are palettes: in their section, in the picker of a color and on the page one of them is changed on", async ({ page }) => {
    const tips = await checkTips(page);
    const section = page.getByRole("region", { name: "Palettes" });

    await followGold(page);
    await section.getByRole("button", { name: /^Los Santos, / }).click();
    await tips.look("the section of the palettes");
    await section.getByRole("button", { name: /^gold/ }).click();
    await expect(page.getByRole("dialog", { name: "gold" })).toBeVisible();
    await tips.look("the page of a color");
    await page.keyboard.press("Escape");

    await layer(page, "Panel").click();
    await page.getByRole("button", { name: "Pick the box color", exact: true }).click();
    await tips.look("the picker of a color that is free");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await layer(page, "Title").click();
    await page.getByRole("button", { name: "Pick the color", exact: true }).click();
    await tips.look("the picker of a color that follows one");
    await page.getByRole("button", { name: "Change gold wherever it is used" }).click();
    await tips.look("the page of a color in the picker");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.evaluate("window.__SATD__.palette.getState().put('shop', { id: 'shop', name: 'Los Santos', colors: [] })");
    await expect(page.getByRole("note", { name: "Palettes with other colors" })).toBeVisible();
    await tips.look("what is said of a project with other colors than the browser");

    expect(tips.list()).toEqual(expect.arrayContaining(["New palette", "Add a color to Los Santos", "More of Los Santos", "Add this color to Los Santos", "ink, 0x10141FFF", "Change gold wherever it is used", "Let go of gold, and keep the color", "Back", "Take a color from the canvas", "Dismiss"]));
  });

  test("does so in every dialog", async ({ page }) => {
    test.slow();

    const tips = await checkTips(page);

    for (const [item, menu, dialog] of [[/^Export to Pawn/, "Export", "Export to Pawn"], [/^Export as a picture/, "Export", "Export as a picture"], [/^Import from Pawn/, "File", "Import from Pawn"]] as const) {
      await pickFromMenu(page, item, menu);
      await expect(page.getByRole("dialog", { name: dialog })).toBeVisible();
      await expect(page.getByRole("dialog").getByText("Loading", { exact: true })).toHaveCount(0);

      for (const more of await page.getByRole("dialog").getByRole("button", { name: "More" }).all()) {
        await more.click();
      }

      await tips.look(`the dialog ${dialog}`);

      if (dialog === "Import from Pawn") {
        await page.getByRole("textbox", { name: "Pawn code" }).fill(SCRIPT);
        await expect(page.getByRole("list", { name: "TextDraws that were found" }).getByText("Found")).toBeVisible();
        await tips.look("what was found in some code");
      }

      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
    }

    const settings = await openSettings(page);

    for (const name of ["Shortcuts", "Canvas", "Editor", "Game files", "About"]) {
      await settings.getByRole("tab", { name }).click();
      await expect(settings.getByRole("tabpanel", { name })).toBeVisible();

      if (name === "Shortcuts") {
        await tips.look("the shortcuts");
        await page.getByRole("textbox", { name: "Search commands" }).fill("undo");
      }

      await tips.look(`the settings, ${name}`);
    }

    await closeSettings(page);

    await openSettings(page, "Editor");
    await page.getByRole("button", { name: "Start the setup again" }).click();
    await expect(page.getByRole("dialog", { name: "Set up SATD" })).toBeVisible();
    await tips.look("the setup");
    await goToStep(page, "Game");
    await tips.look("the setup, the game's screen");
    await goToStep(page, "Assets");
    await tips.look("the setup, the game's assets");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await page.getByRole("button", { name: "Manage custom models" }).click();
    await expect(page.getByRole("dialog", { name: "Custom models" })).toBeVisible();
    await tips.look("the custom models");
    await page.getByLabel("The model file and the texture dictionary").setInputFiles(CHAIR);
    await page.getByRole("button", { name: "Add a model" }).click();
    await expect(page.locator("[data-slot=custom-row]")).toContainText("chair");
    await tips.look("a custom model");
    await page.keyboard.press("Escape");

    await page.keyboard.press("F7");
    await expect(page.getByRole("group", { name: "The game's screen" })).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Copy the callback" })).toBeVisible();
    await tips.look("the preview");
    await page.getByRole("button", { name: "Pick the hover color" }).click();
    await expect(page.getByRole("dialog", { name: "Hover color" })).toBeVisible();
    await tips.look("what picks the hover color");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Back to editing" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await openMenu(page);
    await tips.look("the command menu");
    await page.keyboard.type("grid size");
    await page.keyboard.press("Enter");
    await tips.look("a level of the command menu");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");

    // What stays is gone through before the toast comes, which goes by itself.
    await tips.look("the editor");
    await pickFromMenu(page, "Duplicate project");
    await expect(toast(page, /^Duplicated/)).toBeVisible();
    await tips.look("a toast");

    await pickFromMenu(page, "Delete project");
    await expect(page.getByRole("alertdialog")).toBeVisible();
    await tips.look("a question");

    expect(tips.list()).toEqual(expect.arrayContaining(["Close", "Dismiss", "Remove chair", "Copy the callback", "Pick the hover color", "Black", "White", "Checkerboard", "Color", "Your own picture", ...SCENES.map(scene => scene.title)]));
  });

  test("says nothing over a button that has the focus back from what it opened with the pointer, and takes no Escape for that", async ({ page }) => {
    await setTextDraws(page, TEXTDRAWS);

    const shown = page.locator("[data-slot=tooltip-content]").filter({ visible: true });
    const openers = [
      page.getByRole("button", { name: "Edit", exact: true }),
      page.getByRole("button", { name: "Settings", exact: true }),
      page.locator("aside").getByRole("button", { name: "Pick the color" }).first(),
    ];

    for (const opener of openers) {
      await layer(page, "Title").click();
      await opener.click();
      await expect(page.getByRole("menu").or(page.getByRole("dialog"))).toBeVisible();
      await page.mouse.move(700, 600);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("menu").or(page.getByRole("dialog"))).toHaveCount(0);
      await expect(opener).toBeFocused();
      await expect(shown).toHaveCount(0);
      await page.keyboard.press("Escape");
      await expect(page.getByText("Nothing selected")).toBeVisible();
    }

    // Who goes there with the keys is told its name.
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(shown).toHaveCount(1);
  });

  test("does so where the files of the game are shown: the pickers with pictures and the model that is turned", async ({ page }) => {
    test.slow();

    const game = await writeFolder(new Map([...buildGameFiles(), ...buildModelFiles()]));

    await playGame(page, game);
    await setTextDraws(page, TEXTDRAWS);

    const tips = await checkTips(page);

    for (const name of ["Sprite", "Model"] as const) {
      await tool(page, name).click();
      await expect(page.locator("[data-slot=tool-picker] input")).toBeFocused();
      await tips.look(`the pictures of the picker of ${name}`);
      await page.keyboard.press("Escape");
    }

    await layer(page, "Logo").click();
    await tips.look("the properties of a sprite");
    await page.getByRole("button", { name: "Pick a sprite" }).click();
    await expect(page.getByRole("dialog", { name: "Pick a sprite" }).getByRole("searchbox")).toBeVisible();
    await tips.look("the picker of sprites");
    await page.keyboard.press("Escape");

    await layer(page, "Car").click();
    await expect(page.getByRole("application", { name: /^Infernus/ })).toBeVisible();
    await tips.look("a model that can be turned");

    await openSettings(page, "Game files");
    await tips.look("the files of the game");
    await removeFolder(game);
  });
});
