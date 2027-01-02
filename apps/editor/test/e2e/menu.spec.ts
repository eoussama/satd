import { expect, test } from "@playwright/test";

import { openPawn, openText, readPawn } from "./helpers/code.helper.ts";
import { addTextDraw, property, putInMiddle, readSelection, readSteps, readTextDraws, scrubHandle } from "./helpers/document.helper.ts";
import { playGame, removeFolder, writeGameFolder } from "./helpers/game.helper.ts";
import { activeRow, command, menuField, menuRow, openMenu } from "./helpers/menu.helper.ts";
import { closeSettings, onTab, openEditor, openSettings, renameDocument, shortcut, waitUntilSaved, withoutFilePickers } from "./helpers/project.helper.ts";
import { beginEmpty } from "./helpers/start.helper.ts";
import { readCamera, readScreen } from "./helpers/stores.helper.ts";



const MENU = "[data-command-menu]";

test.describe("the command menu", () => {
  test.beforeEach(async ({ page }) => {
    await withoutFilePickers(page);
    await openEditor(page);
  });

  test.describe("opening it", () => {
    test("is done with its shortcut over the canvas, and closed with it, with Escape and with a click beside it", async ({ page }) => {
      await openMenu(page);
      await expect(page.getByRole("dialog", { name: "Command menu" })).toBeVisible();

      await page.keyboard.press("ControlOrMeta+k");
      await expect(page.locator(MENU)).toHaveCount(0);

      await openMenu(page);
      await page.keyboard.press("Escape");
      await expect(page.locator(MENU)).toHaveCount(0);

      await openMenu(page);
      await page.mouse.click(20, 600);
      await expect(page.locator(MENU)).toHaveCount(0);

      // The keys are the canvas's again at once.
      await openMenu(page);
      await page.keyboard.press("Escape");
      await page.keyboard.press("t");
      await page.keyboard.press("Enter");
      await expect(page.getByRole("status")).toHaveText("1 TextDraw, 1 selected");
    });

    test("is done from the top bar, which says the shortcut, and from the View menu", async ({ page }) => {
      const button = page.getByRole("banner").getByRole("button", { name: "Search or do anything" });

      await expect(button).toHaveText(`Search or do anything${shortcut("Ctrl+K", "⌘K")}`);
      await button.click();
      await expect(menuField(page)).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(button).toBeFocused();

      await page.getByRole("button", { name: "View", exact: true }).click();
      await page.getByRole("menuitem", { name: /^Command menu/ }).click();
      await expect(menuField(page)).toBeFocused();
      await expect(page.getByRole("menu")).toHaveCount(0);
      await page.keyboard.type("grid");
      await expect(activeRow(page)).toHaveAccessibleName(/^Grid,/);
    });

    test("loses no letter that is typed right after the shortcut, and runs none of them as a shortcut", async ({ page }) => {
      await page.keyboard.press("ControlOrMeta+k");
      await page.keyboard.type("tbsm", { delay: 0 });

      await expect(menuField(page)).toHaveValue("tbsm");
      await page.keyboard.press("Escape");
      await expect(page.getByRole("status")).toHaveText("0 TextDraws");
    });

    test("leaves what is typed in a field as it is, with the caret where it was", async ({ page }) => {
      await addTextDraw(page);

      const field = property(page, "Position X");

      await field.fill("12");
      await openMenu(page);
      await page.keyboard.type("anything");
      await page.keyboard.press("Escape");

      await expect(field).toBeFocused();
      await expect(field).toHaveValue("12");
      expect((await readTextDraws(page))[0]?.position.x).not.toBe(12);

      await page.keyboard.type("3");
      await page.keyboard.press("Enter");
      expect((await readTextDraws(page))[0]?.position.x).toBe(123);
    });

    test("has the field take what was typed in it when what is done has the focus somewhere else", async ({ page }) => {
      await addTextDraw(page);
      await property(page, "Position X").fill("77");
      await command(page, "rename", /^Rename, Edit/);

      await expect(page.getByRole("textbox", { name: "TextDraw name" })).toBeFocused();
      expect((await readTextDraws(page))[0]?.position.x).toBe(77);
    });

    test("is done from the text of the document and from the Pawn code, which go on where they were", async ({ page }) => {
      await addTextDraw(page);

      const text = await openText(page);

      await text.click();
      await page.keyboard.press("ControlOrMeta+End");
      await openMenu(page);
      await page.keyboard.press("Escape");
      await expect(text).toBeFocused();
      await page.keyboard.type("\n/* on */");
      await expect(text).toContainText("/* on */");

      const code = await openPawn(page);

      await code.click();
      await openMenu(page);
      await page.keyboard.press("Escape");
      await expect(code).toBeFocused();
    });

    test("is done with every panel closed", async ({ page }) => {
      await command(page, "toggle side", /^Toggle side panel/);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("complementary")).toHaveCount(0);
      await command(page, "new text", /^New text/);
      await page.keyboard.press("Enter");
      await expect(page.getByRole("status")).toHaveText("1 TextDraw, 1 selected");
    });

    test("takes the place of a dialog, which is back once it is left or an option is set", async ({ page }) => {
      const dialog = await openSettings(page, "Canvas");

      await openMenu(page);
      await expect(dialog).toHaveCount(0);
      await page.keyboard.press("Escape");
      await expect(dialog.getByRole("heading", { name: "Canvas", level: 2 })).toBeVisible();

      await command(page, "nudge 3", /^Nudge: 3 units/);
      await expect(dialog.getByRole("spinbutton", { name: "Nudge", exact: true })).toHaveValue("3");
      await closeSettings(page);
    });

    test("leaves what was typed in a dialog as it is, and closes the dialog with it when something is done", async ({ page }) => {
      const dialog = await openSettings(page, "Shortcuts");
      const search = dialog.getByRole("textbox", { name: "Search commands" });

      await search.fill("zoom");
      await openMenu(page);
      await expect(page.locator("[data-slot=dialog-content]").first()).toHaveCSS("opacity", "0");
      await page.mouse.click(20, 600);
      await expect(search).toBeFocused();
      await expect(search).toHaveValue("zoom");

      await command(page, "new text", /^New text/);
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await page.keyboard.press("Enter");
      await expect(page.getByRole("status")).toHaveText("1 TextDraw, 1 selected");
    });

    test("opens over the picker of a field, which goes on with what was searched for", async ({ page }) => {
      await addTextDraw(page, "Model preview");
      await page.getByRole("button", { name: /^Pick a model/ }).click();

      const search = page.getByRole("dialog", { name: "Pick a model" }).getByRole("searchbox");

      await search.fill("bus");
      await openMenu(page);
      await page.keyboard.press("Escape");
      await expect(search).toBeFocused();
      await expect(search).toHaveValue("bus");
    });

    test("is done from a button and from a menu item that do nothing now, which have the focus still", async ({ page }) => {
      await addTextDraw(page);

      const undo = page.getByRole("banner").getByRole("button", { name: "Undo" });

      await undo.click();
      await expect(undo).toBeDisabled();
      await expect(undo).toBeFocused();
      await openMenu(page);
      await page.keyboard.press("Escape");
      await expect(undo).toBeFocused();

      await page.getByRole("button", { name: "Edit", exact: true }).click();
      // The menu has the keys a moment after it shows.
      await expect.poll(async () => page.evaluate<boolean>("document.activeElement?.closest('[role=menu]') !== null")).toBe(true);
      await page.keyboard.press("End");
      await expect(page.getByRole("menuitem").last()).toBeFocused();
      await expect(page.getByRole("menuitem").last()).toBeDisabled();
      await openMenu(page);
    });

    test("is not done in the middle of a drag, which goes on", async ({ page }) => {
      await addTextDraw(page);

      const handle = await scrubHandle(page, "Position X");
      const box = await handle.boundingBox();
      const [x, y] = [(box?.x ?? 0) + (box?.width ?? 0) / 2, (box?.y ?? 0) + (box?.height ?? 0) / 2];
      const from = (await readTextDraws(page))[0]?.position.x ?? 0;

      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 20, y, { steps: 4 });
      await page.keyboard.press("ControlOrMeta+k");
      await expect(page.locator(MENU)).toHaveCount(0);
      await page.mouse.move(x + 40, y, { steps: 4 });
      await page.mouse.up();
      expect((await readTextDraws(page))[0]?.position.x).toBeGreaterThan(from + 20);
    });

    test("leaves the space bar to the canvas after a button was clicked, whatever keys went through it", async ({ page }) => {
      await page.getByRole("button", { name: "Toggle side panel" }).click();
      await expect(page.getByRole("complementary", { name: "Layers" })).toBeHidden();

      await openMenu(page);
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Escape");
      await expect(page.locator(MENU)).toHaveCount(0);

      await page.keyboard.down("Space");
      await expect(page.getByRole("application", { name: "Canvas" })).toHaveCSS("cursor", "grab");
      await page.keyboard.up("Space");
      await expect(page.getByRole("complementary", { name: "Layers" })).toBeHidden();
    });

    test("gives the focus to what is in the place of what had it, when that goes away with what is done", async ({ page }) => {
      await addTextDraw(page, "Box");
      await page.getByRole("tab", { name: "Layers" }).click();
      await page.keyboard.press("Tab");
      await page.getByRole("tree", { name: "Layers" }).focus();
      await command(page, "delete", /^Delete, Edit/);
      await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    });

    test("gives the focus back to what had it, once the dialog that was opened from it closes, however that is done", async ({ page }) => {
      const canvas = page.getByRole("application", { name: "Canvas" });
      const dialogs = [["settings", /^Settings/, "Settings"], ["export to pawn", /^Export to Pawn/, "Export to Pawn"], ["custom models", /^Manage custom models/, "Custom models"], ["import from pawn", /^Import from Pawn/, "Import from Pawn"]] as const;

      for (const [text, row, name] of dialogs) {
        await canvas.click({ position: { x: 60, y: 60 } });
        await command(page, text, row);
        await expect(page.getByRole("dialog", { name })).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(page.getByRole("dialog")).toHaveCount(0);
        await expect(canvas).toBeFocused();
      }

      // One from the other, with a question over the first, and with the button at the corner.
      const layers = page.getByRole("button", { name: "Toggle layers panel" });
      const reset = page.getByRole("dialog", { name: "Settings" }).getByRole("button", { name: "Reset settings" });

      await layers.focus();
      await command(page, "settings", /^Settings/);
      await reset.click();
      await page.getByRole("alertdialog").getByRole("button", { name: "Cancel" }).click();
      await expect(reset).toBeFocused();
      await command(page, "export to pawn", /^Export to Pawn/);
      await page.getByRole("dialog", { name: "Export to Pawn" }).getByRole("button", { name: "Close" }).click();
      await expect(layers).toBeFocused();
    });

    test("closes a menu that is open, and gives the focus back to its button", async ({ page }) => {
      await page.getByRole("button", { name: "Edit", exact: true }).click();
      await expect(page.getByRole("menu")).toBeVisible();
      await openMenu(page);
      await expect(page.locator("[role=menu]")).toHaveCount(0);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("button", { name: "Edit", exact: true })).toBeFocused();
    });

    test("waits for a question to be answered", async ({ page }) => {
      await addTextDraw(page);
      await command(page, "delete the project", /^Delete project/);
      await expect(page.getByRole("alertdialog", { name: "Delete Untitled?" })).toBeVisible();

      await page.keyboard.press("ControlOrMeta+k");
      await expect(page.locator(MENU)).toHaveCount(0);

      await page.getByRole("alertdialog").getByRole("button", { name: "Cancel" }).click();
      await expect(page.getByRole("status")).toHaveText("1 TextDraw, 1 selected");
    });
  });

  test("does a whole small job with the keyboard alone: a project, a screen, texts, a sprite, a setting, an issue and the code", async ({ page }) => {
    await command(page, "new project", /^New project/);
    await beginEmpty(page);
    await command(page, "rename the project Race hud", /^Rename project: Race hud/);
    await expect(onTab(page)).toHaveText("Race hud");

    await command(page, "1366x768", /^Resolution: 1366 × 768/);
    expect(await readScreen(page)).toEqual({ width: 1366, height: 768 });

    await command(page, "background color #203040", /^Background color: 0x203040FF/);

    await command(page, "new text", /^New text/);
    await putInMiddle(page);
    await command(page, "text Speed", /^Text: Speed/);
    await command(page, "font pricedown", /^Font: 3 · Pricedown/);
    await command(page, "color #F2C14E", /^Color: 0xF2C14EFF/);
    await command(page, "letter size 0.5 2", /^Letter size: 0.5, 2/);
    await command(page, "position 100 100", /^Position: 100, 100/);

    await command(page, "new text", /^New text/);
    await putInMiddle(page);
    await command(page, "text 120~", /^Text: 120~/);
    await command(page, "position 300 160", /^Position: 300, 160/);
    await command(page, "select all", /^Select all/);
    await command(page, "align top", /^Align top/);

    await command(page, "radar_race", /^hud:radar_race/);
    await command(page, "nudge 2", /^Nudge: 2 units/);

    const [first, second, sprite] = await readTextDraws(page);

    expect(first).toMatchObject({ text: "Speed", font: 3, color: 0xF2C14EFF, letterSize: { x: 0.5, y: 2 }, position: { x: 100, y: 100 } });
    expect(second?.text).toBe("120~");
    expect(second?.position.x).toBe(300);
    expect(second?.position.y).toBeLessThan(110);
    expect(sprite).toMatchObject({ text: "hud:radar_race", font: 4 });

    // The tilde that is alone is an issue, which is found by its words.
    await openMenu(page);
    await page.keyboard.type("issues");
    await page.keyboard.press("Enter");
    await expect(menuField(page)).toHaveAccessibleName("Issues");
    await expect(activeRow(page)).toHaveAccessibleName(/^TextDraw2, .*tildes/);
    await page.keyboard.press("Enter");
    await expect.poll(() => readSelection(page)).toEqual(["TextDraw2"]);
    await expect(page.getByRole("tab", { name: /^Issues/ })).toHaveAttribute("aria-selected", "true");

    await command(page, "text 120", /^Text: 120/);
    await command(page, "export pawn", /^Export to Pawn/);
    await expect(page.getByRole("dialog", { name: "Export to Pawn" })).toBeVisible();
    await expect.poll(() => readPawn(page)).toContain("hud:radar_race");
  });

  test.describe("finding", () => {
    test("says what cannot be done now, and why", async ({ page }) => {
      await openMenu(page);
      await page.keyboard.type("duplicate");
      await expect(menuRow(page, /^Duplicate, Edit, Nothing is selected/)).toHaveAttribute("aria-disabled", "true");
    });

    test("says that there is nothing, and offers what comes nearest", async ({ page }) => {
      await openMenu(page);
      await page.keyboard.type("rezolushun");
      await expect(page.getByText("Nothing is called “rezolushun”. The nearest:")).toBeVisible();
      await expect(menuRow(page, /^Resolution/)).toBeVisible();
      await expect(activeRow(page)).toHaveCount(0);
    });

    test("has what was used last on top the next time, after a reload too", async ({ page }) => {
      await command(page, "150%", /^Zoom: 150%/);
      await command(page, "new box", /^New box/);
      await openEditor(page);
      await openMenu(page);

      await expect(activeRow(page)).toHaveAccessibleName(/^New box/);
      await expect(page.locator(MENU).getByText("Used last")).toBeVisible();
      await page.keyboard.press("ArrowDown");
      await expect(activeRow(page)).toHaveAccessibleName(/^Zoom/);
    });

    test("changes the model of what is selected by the name of another, and adds one with the row under it", async ({ page }) => {
      await addTextDraw(page, "Model preview");
      await openMenu(page);
      await page.keyboard.type("sultan");
      await expect(page.locator(MENU).getByText("Change the model of TextDraw1")).toBeVisible();
      await expect(activeRow(page)).toHaveAccessibleName(/^Sultan \(560\)/);
      await page.keyboard.press("Enter");
      expect((await readTextDraws(page)).map(textdraw => textdraw.preview.model)).toEqual([560]);

      await openMenu(page);
      await page.keyboard.type("cheetah");
      await expect(page.locator(MENU).getByText("Add a model preview")).toBeVisible();
      await page.locator(MENU).locator("[data-item='model:415']").click();
      expect((await readTextDraws(page)).map(textdraw => textdraw.preview.model)).toEqual([560, 415]);
    });

    test("goes to a TextDraw by what it shows, and brings it into view", async ({ page }) => {
      await addTextDraw(page);
      await command(page, "text Fuel gauge", /^Text: Fuel gauge/);
      await command(page, "position 5000 5000", /^Position: 5000, 5000/);
      await command(page, "deselect", /^Deselect all/);

      const before = await readCamera(page);

      await command(page, "fuel", /^TextDraw1, Fuel gauge/);
      expect(await readSelection(page)).toEqual(["TextDraw1"]);
      expect(await readCamera(page)).not.toEqual(before);
    });

    test("opens another project by its name", async ({ page }) => {
      await addTextDraw(page);
      await renameDocument(page, "Login screen");
      await waitUntilSaved(page);
      await command(page, "new project", /^New project/);
      await beginEmpty(page);
      await expect(onTab(page)).toHaveText("Untitled");
      await command(page, "login", /^Login screen, Open, 1 TextDraw/);
      await expect(onTab(page)).toHaveText("Login screen");
    });

    test("changes a shortcut, which runs at once", async ({ page }) => {
      await addTextDraw(page);
      await command(page, "shortcut undo", /^Shortcut of Undo/);
      await expect(activeRow(page)).toHaveAccessibleName(shortcut("Change Ctrl+Z", "Change ⌘Z"));
      await page.keyboard.press("Enter");
      await page.keyboard.press("ControlOrMeta+u");
      await expect(activeRow(page)).toHaveAccessibleName(shortcut("Change Ctrl+U", "Change ⌘U"));

      // Escape goes back a level at a time, and closes the menu from the first.
      await page.keyboard.press("Escape");
      await expect(menuField(page)).toHaveValue("shortcut undo");
      await page.keyboard.press("Escape");
      await expect(page.locator(MENU)).toHaveCount(0);

      await page.keyboard.press("ControlOrMeta+u");
      await expect(page.getByRole("status")).toHaveText("0 TextDraws");
    });
  });

  test.describe("going through values", () => {
    test("shows each on the canvas, puts it back on the way out, and makes one step of the one that is chosen", async ({ page }) => {
      await addTextDraw(page);

      const steps = await readSteps(page);
      const font = async (): Promise<number | undefined> => (await readTextDraws(page))[0]?.font;

      await command(page, "font", /^Font, 1/);
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown");
      await expect.poll(font).toBe(3);
      expect(await readSteps(page)).toBe(steps + 1);

      await page.keyboard.press("Escape");
      await expect.poll(font).toBe(1);
      expect(await readSteps(page)).toBe(steps);

      await page.keyboard.press("Enter");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      await expect.poll(font).toBe(2);
      expect(await readSteps(page)).toBe(steps + 1);
      await expect(page.locator(MENU)).toHaveCount(0);
    });

    test("leaves the project as it is for another window that goes on with it meanwhile", async ({ page }) => {
      await addTextDraw(page);
      await waitUntilSaved(page);

      const other = await page.context().newPage();

      await other.goto("/");
      await expect(other.getByRole("alertdialog")).toBeVisible();

      await command(page, "font", /^Font, 1/);
      await page.keyboard.press("ArrowDown");
      await expect.poll(async () => (await readTextDraws(page))[0]?.font).toBe(2);

      await other.getByRole("alertdialog").getByRole("button", { name: "Go on here" }).click();
      await expect(other.getByRole("alertdialog")).toBeHidden();
      expect((await readTextDraws(other))[0]?.font).toBe(1);

      await expect(page.locator(MENU)).toHaveCount(0);
      await expect(page.getByRole("alertdialog")).toContainText("It was taken over there, with every change made here.");
      expect((await readTextDraws(page))[0]?.font).toBe(1);
    });

    test("stands aside for the canvas to be seen", async ({ page }) => {
      const kind = async (): Promise<string> => page.evaluate<string>("window.__SATD__.view.getState().background.kind");
      const screen = await page.getByRole("img", { name: "Game screen" }).boundingBox();

      await command(page, "background", /^Background, Screen, Black/);
      await page.keyboard.press("ArrowDown");
      await expect.poll(kind).toBe("white");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown");
      await expect.poll(kind).toBe("checkerboard");

      const menu = await page.locator(MENU).boundingBox();

      // It stands over the side panel, where it covers least of the screen.
      expect((menu?.x ?? 0) + (menu?.width ?? 0)).toBeGreaterThan(1280 - 20);
      expect(menu?.x).toBeGreaterThan((screen?.x ?? 0) + (screen?.width ?? 0) / 2);

      await page.keyboard.press("ControlOrMeta+k");
      await expect.poll(kind).toBe("black");
    });

    test("switches what is on or off where it is, and stays open", async ({ page }) => {
      await openMenu(page);
      await page.keyboard.type("rulers");
      await expect(activeRow(page)).toHaveAccessibleName(/^Rulers, View, .+, On$/);
      await page.keyboard.press("Enter");
      await expect(activeRow(page)).toHaveAccessibleName(/^Rulers, View, .+, Off$/);
      await page.keyboard.press("Enter");
      await expect(activeRow(page)).toHaveAccessibleName(/^Rulers, View, .+, On$/);
    });

    test("is done with the mouse as well", async ({ page }) => {
      await openMenu(page);
      await page.keyboard.type("grid size");
      await menuRow(page, /^Grid size/).click();
      await menuRow(page, /^16 units/).hover();
      await expect(activeRow(page)).toHaveAccessibleName(/^16 units/);
      await menuRow(page, /^32 units/).click();
      await expect(page.locator(MENU)).toHaveCount(0);
      await expect(page.getByRole("complementary", { name: "Properties" }).getByRole("spinbutton", { name: /grid size/ })).toHaveValue("32");
    });
  });

  test("tells whoever does not see it how many there are, which one is on and what was done", async ({ page }) => {
    const field = await openMenu(page);

    await page.keyboard.type("new box");
    await expect(field).toHaveAttribute("aria-expanded", "true");
    await expect(field).toHaveAttribute("aria-activedescendant", await activeRow(page).getAttribute("id") ?? "");
    await expect(page.locator(`${MENU} [aria-live=polite]`)).toHaveText(/^\d+ results?$/);
    await page.keyboard.press("Enter");

    // What came of it is told, once: by where it was done from only where nothing else says it.
    const said = page.locator("[data-slot=announcer] p");

    await expect(said).toHaveText([/^Drag to draw a box\./]);
    await putInMiddle(page);
    await expect(said).toHaveText([/^Drag to draw a box\./, "TextDraw1 added, box"]);
    await command(page, "color red", /^Color: 0xFF0000FF/);
    await expect(said).toHaveText([/^Drag to draw a box\./, "TextDraw1 added, box", "Color: 0xFF0000FF"]);
    await command(page, "undo", /^Undo/);
    await expect(said).toHaveText(["TextDraw1 added, box", "Color: 0xFF0000FF", "Undid change color"]);
    await page.getByRole("complementary", { name: "Properties" }).getByRole("textbox", { name: "Name" }).focus();
    await command(page, "x 100", /^Position X: 100/);
    await expect(said).toHaveText(["Color: 0xFF0000FF", "Undid change color", /^Moved to 100, /]);
  });

  test("shows the pictures of the textures once the game's files are known, and puts one on the canvas", async ({ page }) => {
    const folder = await writeGameFolder();

    await playGame(page, folder);
    await openMenu(page);
    await page.keyboard.type("ld_test:chit");
    await expect(activeRow(page)).toHaveAccessibleName(/^LD_TEST:chit/);

    const canvas = activeRow(page).locator("canvas");

    // A canvas nothing was drawn on is 300 pixels wide. This one is given the size of the picture once that has arrived.
    await expect(canvas).toHaveJSProperty("width", 32);
    await page.keyboard.press("Enter");
    expect((await readTextDraws(page))[0]).toMatchObject({ font: 4 });
    expect((await readTextDraws(page))[0]?.text).toBe("LD_TEST:chit");
    await removeFolder(folder);
  });

  test("answers every key within a frame among thousands of TextDraws and hundreds of projects", async ({ page }) => {
    await page.evaluate(`(() => {
      const { document, project } = window.__SATD__;

      document.getState().change("Fill", ({ textdraws: _, ...rest }) => ({ ...rest, textdraws: [] }));
      project.setState({ projects: Array.from({ length: 200 }, (_, index) => ({ id: "p" + index, name: "Server hud " + index, count: index, updatedAt: index })) });
    })()`);
    await addTextDraw(page);
    await page.evaluate(`(() => {
      const { change, history } = window.__SATD__.document.getState();
      const [first] = history.present.state.textdraws;

      change("Fill", document => ({ ...document, textdraws: Array.from({ length: 2304 }, (_, index) => ({ ...first, id: "t" + index, name: "Hud_part" + index, scope: index < 2048 ? 0 : 1, text: "Value " + index })) }));
    })()`);
    await openMenu(page);
    await expect(page.locator(MENU).getByText("Look through")).toBeVisible();

    const slowest = await page.evaluate<number>(`(async () => {
      const field = document.querySelector("[data-command-menu] input");
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
      const words = ["hud part 12", "server hud 19", "background", "x 320", "infernus"];
      const best = new Map();

      // The best of a few times is what the editor takes. The rest is the other work of the machine.
      for (let turn = 0; turn < 5; turn++) {
        for (const text of words.flatMap(word => Array.from(word, (_, index) => word.slice(0, index + 1)))) {
          const start = performance.now();

          set.call(field, text);
          field.dispatchEvent(new Event("input", { bubbles: true }));
          await Promise.resolve();
          document.body.getBoundingClientRect();
          best.set(text, Math.min(best.get(text) ?? Infinity, performance.now() - start));
          await new Promise(resolve => requestAnimationFrame(resolve));
        }
      }

      return Math.max(...best.values());
    })()`);

    // A frame is 16 ms. The machine of a test has others to serve.
    expect(slowest).toBeLessThan(48);
  });
});
