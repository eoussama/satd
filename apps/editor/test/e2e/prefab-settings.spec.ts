import { expect, test } from "@playwright/test";

import { openText, readText } from "./helpers/code.helper.ts";
import { canvasText, canvasToWindow, layer, property, readSteps, readTextDraws } from "./helpers/document.helper.ts";
import { groupRow } from "./helpers/group.helper.ts";
import { command, menuRow, openMenu } from "./helpers/menu.helper.ts";
import { pick } from "./helpers/piece.helper.ts";
import { dropText, editOriginal, makePrefab, prefabNotice, prefabPicker, prefabSection, savePrefab } from "./helpers/prefab.helper.ts";
import { openEditor, tab, toast, waitUntilSaved } from "./helpers/project.helper.ts";
import { givenField, makeCard, readGiven, readPart, readSettings, selectNothing, setCard, settingButton, settingsSection } from "./helpers/setting.helper.ts";



const [GOLD, RED] = [0xF2C14EFF, 0xE5484DFF];

test.describe("the settings of a prefab", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
  });

  test("are made of a text, a color and a number on its tab, and are what each copy can have its own of", async ({ page }) => {
    test.slow();
    await setCard(page);
    await page.evaluate("window.__SATD__.document.getState().select(['Title'])");
    await expect(page.getByRole("textbox", { name: "Text", exact: true })).toBeVisible();
    await expect(page.locator("[data-slot=setting-button]")).toHaveCount(0);

    await makeCard(page);
    expect(await readSettings(page)).toEqual([["Name", "Pistol"], ["Accent", GOLD], ["Stock", 60]]);

    // The project has the bar by now, and one copy has all from the prefab.
    await waitUntilSaved(page);
    await tab(page, "Untitled").click();
    await groupRow(page, "Card").click();
    await expect(givenField(page, "Name")).toHaveValue("Pistol");
    await expect(prefabSection(page)).toContainText("It is as the original, in its own place.");
    await page.keyboard.press("ControlOrMeta+d");
    await expect(groupRow(page, "Card 2")).toBeVisible();

    const before = await readSteps(page);
    const full = (await readPart(page, "bar_fill"))[0]![2];

    await givenField(page, "Name").fill("Rifle");
    await givenField(page, "Accent").fill("#E5484D");
    await page.keyboard.press("Enter");
    await givenField(page, "Stock").fill("30");
    await page.keyboard.press("Enter");
    expect(await readGiven(page)).toEqual([{}, { name: "Rifle", accent: RED, stock: 30 }]);
    expect((await readPart(page, "Title")).map(([text]) => text)).toEqual(["Pistol", "Rifle"]);
    expect((await readPart(page, "Price")).map(([, color]) => color)).toEqual([GOLD, RED]);
    expect((await readPart(page, "bar_fill")).map(([, color, width]) => [color, width])).toEqual([[GOLD, full], [RED, Math.round(full / 2)]]);
    expect(await readSteps(page)).toBe(before + 3);
    await expect(prefabSection(page).getByRole("list")).toHaveCount(0);

    // Each goes back by itself, and the button goes with that.
    await prefabSection(page).getByRole("button", { name: "Put back Accent" }).click();
    expect(await readGiven(page)).toEqual([{}, { name: "Rifle", stock: 30 }]);
    await expect(prefabSection(page).getByRole("button", { name: "Put back Accent" })).toBeHidden();
    await prefabSection(page).getByRole("button", { name: "Put back what was changed" }).click();
    expect(await readGiven(page)).toEqual([{}, {}]);
    expect((await readPart(page, "Title")).map(([text]) => text)).toEqual(["Pistol", "Pistol"]);
  });

  test("are changed in the original for every copy that was given nothing else, and kept by one that was", async ({ page }) => {
    test.slow();
    await makeCard(page);
    await waitUntilSaved(page);
    await tab(page, "Untitled").click();
    await groupRow(page, "Card").click();
    await page.keyboard.press("ControlOrMeta+d");
    await givenField(page, "Name").fill("Rifle");
    await waitUntilSaved(page);

    await tab(page, "Card").click();
    await settingsSection(page).getByRole("textbox", { name: "Name" }).fill("Knife");
    await settingsSection(page).getByRole("textbox", { name: "Accent" }).fill("#00FF00");
    await page.keyboard.press("Enter");
    await waitUntilSaved(page);
    await tab(page, "Untitled").click();
    await expect.poll(async () => (await readPart(page, "Title")).map(([text]) => text)).toEqual(["Knife", "Rifle"]);
    expect((await readPart(page, "Price")).map(([, color]) => color)).toEqual([0x00FF00FF, 0x00FF00FF]);

    // With both selected what differs is said, and what is typed is for both.
    await groupRow(page, "Card 2").click();
    await groupRow(page, "Card").last().click({ modifiers: ["ControlOrMeta"] });
    await expect(prefabSection(page)).toContainText("2 copies of Card");
    await expect(givenField(page, "Name")).toHaveAttribute("placeholder", "Mixed");
    await givenField(page, "Name").fill("Bow");
    expect(await readGiven(page)).toEqual([{ name: "Bow" }, { name: "Bow" }]);

    // One that is behind takes nothing before it is up to date.
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("ControlOrMeta+z");
    await page.keyboard.press("ControlOrMeta+z");
    await expect(prefabNotice(page)).toBeVisible();
    await groupRow(page, "Card 2").click();
    await expect(givenField(page, "Name")).toBeDisabled();
    await prefabSection(page).getByRole("button", { name: "Bring up to date" }).click();
    await expect(givenField(page, "Name")).toBeEnabled();
    await expect(givenField(page, "Name")).toHaveValue("Rifle");
  });

  test("are typed right on the canvas where a text takes one: what the copy is given there, and the setting itself on the tab of the prefab", async ({ page }) => {
    test.slow();
    await makeCard(page);
    await waitUntilSaved(page);
    await tab(page, "Untitled").click();
    await groupRow(page, "Card").click();
    await page.keyboard.press("ControlOrMeta+d");

    /**
     * @description
     * Type in the title of the copy that is selected
     *
     * @param text - What it says from then on
     * @returns A promise that settles once the canvas has the keys again
     */
    const type = async (text: string): Promise<void> => {
      await page.getByRole("application", { name: "Canvas" }).focus();
      await page.keyboard.press("Enter");
      await expect(canvasText(page)).toBeFocused();
      await page.keyboard.type(text);
    };

    await page.evaluate("(({ history, select }) => select([history.present.state.textdraws.filter(textdraw => textdraw.part === 'Title').at(-1).id]))(window.__SATD__.document.getState())");
    await expect(prefabSection(page)).toContainText("Nothing was changed on it.");

    const steps = await readSteps(page);

    await type("Rifle");
    expect(await readGiven(page)).toEqual([{}, { name: "Rifle" }]);
    expect(await readSteps(page)).toBe(steps + 1);
    await expect(prefabSection(page)).toContainText("It has what the copy was given.");
    await page.keyboard.press("Escape");

    // It is in the row of the setting, and no change by hand.
    await groupRow(page, "Card 2").click();
    await expect(givenField(page, "Name")).toHaveValue("Rifle");
    await expect(prefabSection(page).getByRole("list")).toHaveCount(0);

    // A double click right on it is enough, and the copy stays selected as one.
    const title = (await readTextDraws(page)).filter(({ part }) => part === "Title").at(-1);
    const place = await canvasToWindow(page, { x: (title?.position.x ?? 0) + 6, y: (title?.position.y ?? 0) + (title?.letterSize.y ?? 0) * 4.5 });

    await page.mouse.dblclick(place.x, place.y);
    await expect(canvasText(page)).toBeFocused();
    await page.keyboard.type("Shotgun");
    expect(await readGiven(page)).toEqual([{}, { name: "Shotgun" }]);
    await expect(givenField(page, "Name")).toHaveValue("Shotgun");
    await page.keyboard.press("Escape");
    await page.keyboard.press("ControlOrMeta+z");
    expect(await readGiven(page)).toEqual([{}, { name: "Rifle" }]);

    await prefabSection(page).getByRole("button", { name: "Put back Name" }).click();
    expect(await readGiven(page)).toEqual([{}, {}]);
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("ControlOrMeta+z");
    await waitUntilSaved(page);

    // On the tab of the prefab every copy that has none of its own follows.
    await tab(page, "Card").click();
    await page.evaluate("window.__SATD__.document.getState().select(['Title'])");
    await type("Knife");
    expect((await readSettings(page))[0]).toEqual(["Name", "Knife"]);
    await page.keyboard.press("Escape");
    await selectNothing(page);
    await expect(settingsSection(page).getByRole("textbox", { name: "Name" })).toHaveValue("Knife");
    await waitUntilSaved(page);
    await tab(page, "Untitled").click();
    await expect.poll(async () => (await readPart(page, "Title")).map(([text]) => text)).toEqual(["Knife", "Rifle"]);
  });

  test("are there again with what each copy was given as the original takes one out and brings it back", async ({ page }) => {
    test.slow();
    await makeCard(page);
    await waitUntilSaved(page);
    await tab(page, "Untitled").click();
    await groupRow(page, "Card").click();
    await givenField(page, "Name").fill("Rifle");
    await givenField(page, "Accent").fill("#E5484D");
    await page.keyboard.press("Enter");
    await waitUntilSaved(page);

    await tab(page, "Card").click();
    await settingsSection(page).getByRole("button", { name: "More of Accent" }).click();
    await page.getByRole("menuitem", { name: "Remove" }).click();
    await waitUntilSaved(page);
    await tab(page, "Untitled").click();
    await expect.poll(async () => (await readPart(page, "Price")).map(([, color]) => color)).toEqual([GOLD]);
    await groupRow(page, "Card").click();
    await expect(givenField(page, "Name")).toHaveValue("Rifle");
    await expect(givenField(page, "Accent")).toHaveCount(0);

    await tab(page, "Card").click();
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("ControlOrMeta+z");
    await expect(settingsSection(page).getByRole("button", { name: "More of Accent" })).toBeVisible();

    // The one text that takes the name is cut, and the setting comes back with it.
    await layer(page, "Title").click();
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("ControlOrMeta+x");
    await expect.poll(async () => (await readSettings(page)).map(([name]) => name)).toEqual(["Accent", "Stock"]);
    await waitUntilSaved(page);
    await page.keyboard.press("ControlOrMeta+v");
    await expect.poll(async () => (await readSettings(page)).map(([name]) => name)).toEqual(["Accent", "Stock", "Name"]);
    await waitUntilSaved(page);

    await tab(page, "Untitled").click();
    await expect.poll(async () => (await readPart(page, "Price")).map(([, color]) => color)).toEqual([RED]);
    expect((await readPart(page, "Title")).map(([text]) => text)).toEqual(["Rifle"]);
  });

  test("are what is ready-made in a copy is set to once that is made unique, wherever it stands", async ({ page }) => {
    await makeCard(page);
    await waitUntilSaved(page);
    await tab(page, "Untitled").click();
    await groupRow(page, "Card").click();
    await givenField(page, "Stock").fill("30");
    await page.keyboard.press("Enter");
    await page.getByRole("application", { name: "Canvas" }).focus();
    // Where its edges fall on the pixels of the screen is another place for each of these.
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowDown");
    await prefabSection(page).getByRole("button", { name: "Make unique" }).click();
    await expect(prefabSection(page)).toBeHidden();
    await groupRow(page, "Card").locator("[data-row-action=fold]").click();
    await groupRow(page, "Progress bar").click();
    await expect(page.getByRole("heading", { name: "Progress bar" })).toBeVisible();
    await expect(page.getByLabel("Full", { exact: true })).toHaveValue("30");
  });

  test("are renamed, moved, let go of and taken out on the tab of the prefab, each as one step", async ({ page }) => {
    test.slow();
    await makeCard(page);

    const section = settingsSection(page);
    const before = await readSteps(page);

    await section.getByRole("button", { name: "More of Accent" }).click();
    await page.getByRole("menuitem", { name: "Rename" }).click();
    await expect(page.getByRole("textbox", { name: "Name of the setting" })).toBeFocused();
    await page.keyboard.type("Main color");
    await page.keyboard.press("Enter");
    await expect(section.getByRole("button", { name: "More of Main color" })).toBeFocused();

    await page.keyboard.press("Enter");
    await page.getByRole("menuitem", { name: "Move up" }).click();
    expect((await readSettings(page)).map(([name]) => name)).toEqual(["Main color", "Name", "Stock"]);

    await section.getByRole("button", { name: "More of Name" }).click();
    await page.getByRole("menuitem", { name: "Remove" }).click();
    expect((await readSettings(page)).map(([name]) => name)).toEqual(["Main color", "Stock"]);
    await expect(section.getByRole("button", { name: "More of Stock" })).toBeFocused();
    expect(await readSteps(page)).toBe(before + 3);

    await layer(page, "Price").click();
    await settingButton(page, "Main color").click();
    await expect(page.getByRole("dialog")).toContainText("Used in 2 places");
    await page.getByRole("dialog").getByRole("button", { name: "Let go of Main color, and keep the color" }).click();
    await expect(settingButton(page, "Color")).toBeVisible();
    expect(await readSettings(page)).toEqual([["Main color", GOLD], ["Stock", 60]]);
    await page.keyboard.press("Escape");

    await selectNothing(page);
    await section.getByRole("button", { name: "More of Main color" }).click();
    await page.getByRole("menuitem", { name: "Select what takes it" }).click();
    await expect(page.getByRole("heading", { name: "Progress bar" })).toBeVisible();
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
  });

  test("are kept by the browser, in the file of the prefab and in that of a project", async ({ context, page }) => {
    test.slow();
    await makeCard(page);
    await waitUntilSaved(page);
    await tab(page, "Untitled").click();
    await groupRow(page, "Card").click();
    await givenField(page, "Name").fill("Rifle");
    await waitUntilSaved(page);
    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await groupRow(page, "Card").click();
    await expect(givenField(page, "Name")).toHaveValue("Rifle");
    await expect(givenField(page, "Accent")).toHaveValue("0xF2C14EFF");

    const file = await savePrefab(page, "Card");
    const other = await (await context.browser()!.newContext()).newPage();

    await openEditor(other);
    await dropText(other, "Card.tdp", file);
    await expect(toast(other, "Card is among your prefabs.")).toBeVisible();
    await pick(other, "card");
    await other.keyboard.press("Enter");
    await expect(prefabSection(other)).toContainText("Copy of Card");
    await givenField(other, "Stock").fill("10");
    await other.keyboard.press("Enter");
    expect(await readGiven(other)).toEqual([{ stock: 10 }]);
    await other.context().close();
  });

  test("are found by their names in the command menu, on the tab of the prefab and for a copy", async ({ page }) => {
    await makeCard(page);
    await openMenu(page);
    await page.keyboard.type("accent #E5484D");
    await expect(menuRow(page, /^Accent: 0xE5484DFF/)).toBeVisible();
    await page.keyboard.press("Enter");
    expect((await readSettings(page))[1]).toEqual(["Accent", RED]);

    await waitUntilSaved(page);
    await tab(page, "Untitled").click();
    await groupRow(page, "Card").click();
    await openMenu(page);
    await page.keyboard.type("stock 20");
    await expect(menuRow(page, /^Stock: 20/)).toBeVisible();
    await page.keyboard.press("Enter");
    expect(await readGiven(page)).toEqual([{ stock: 20 }]);
    await command(page, "put back stock", /^Put back Stock/);
    expect(await readGiven(page)).toEqual([{}]);
  });

  test("stand in the text of the prefab, and what a copy was given in that of the project", async ({ page }) => {
    test.slow();
    await makeCard(page);

    const field = await openText(page);

    await expect.poll(async () => readText(page)).toContain("@settings {\n  $name: \"Pistol\";\n  $accent: #F2C14EFF;\n  $stock: 60 0 100;\n}\n");
    await field.getByText("$accent: #F2C14EFF;").first().click();
    await page.keyboard.press("End");
    await page.keyboard.press("ArrowLeft");
    for (let index = 0; index < 9; index++) {
      await page.keyboard.press("Shift+ArrowLeft");
    }
    await page.keyboard.type("#E5484D");
    expect((await readSettings(page))[1]).toEqual(["Accent", GOLD]);
    await page.keyboard.press("ArrowDown");
    await expect.poll(async () => (await readSettings(page))[1]).toEqual(["Accent", RED]);
    expect(await readText(page)).toContain("$accent: #E5484D;\n");

    await waitUntilSaved(page);
    await tab(page, "Untitled").click();
    await groupRow(page, "Card").click();
    await givenField(page, "Accent").fill("#000000");
    await page.keyboard.press("Enter");
    await expect.poll(async () => readText(page)).toContain("  prefab-settings: \"accent\" #000000FF;\n");
  });

  test("are there from the start where something ready-made is made a prefab", async ({ page }) => {
    await setCard(page);
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("Delete");
    await page.keyboard.press("p");
    await page.keyboard.type("button");
    await page.keyboard.press("Enter");
    await expect(prefabPicker(page)).toBeHidden();
    await page.keyboard.press("Enter");
    // The caret is in its text, where no key is a shortcut of the canvas.
    await page.getByRole("button", { name: "Make a prefab" }).click();
    await expect(prefabSection(page)).toContainText("Copy of Rounded button");

    await givenField(page, "Text").fill("Buy");
    await givenField(page, "Corner").fill("0");
    await page.keyboard.press("Enter");
    expect(await readGiven(page)).toEqual([{ text: "Buy", corner: 0 }]);
    // With no corner it is drawn of its fill and its text alone.
    expect(await page.evaluate("window.__SATD__.document.getState().history.present.state.textdraws.length")).toBe(2);
  });

  test("reach a copy that shows more than the original does, as the color of a ring that is empty there", async ({ page }) => {
    await pick(page, "radial");
    await page.keyboard.press("Enter");
    await property(page, "Full").fill("0");
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Make a prefab" }).click();
    await expect(prefabSection(page)).toContainText("Copy of Radial progress");
    await givenField(page, "Full").fill("50");
    await page.keyboard.press("Enter");

    await editOriginal(page, "Radial progress");
    await settingsSection(page).getByRole("textbox", { name: "Color", exact: true }).fill("0xE5484DFF");
    await page.keyboard.press("Enter");
    await waitUntilSaved(page);
    await tab(page, "Untitled").click();

    await expect.poll(async () => (await readTextDraws(page)).filter(({ color }) => color === RED)).toHaveLength(12);
  });

  test("are made, set and put back with the keys alone", async ({ page }) => {
    test.slow();
    await setCard(page);
    await makePrefab(page, "Card");
    await editOriginal(page, "Card");
    await layer(page, "Title").click();
    await page.getByRole("button", { name: "Toggle properties panel" }).focus();
    await page.keyboard.press("Tab");
    await expect(settingButton(page, "Text")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("textbox", { name: "Name of the new setting" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(settingButton(page, "Text")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("textbox", { name: "Name of the new setting" })).toBeFocused();
    await page.keyboard.type("Name");
    await page.keyboard.press("Enter");
    await expect(settingButton(page, "Name")).toBeFocused();

    // What lets go of it is the next stop behind its name.
    await page.keyboard.press("Enter");
    await expect(page.getByRole("textbox", { name: "Name of the setting" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Let go of Name, and keep the text" })).toBeFocused();
    await page.keyboard.press("Escape");

    await waitUntilSaved(page);
    await tab(page, "Untitled").click();
    await groupRow(page, "Card").click();
    await givenField(page, "Name").focus();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("Rifle");
    await page.keyboard.press("Tab");
    await expect(prefabSection(page).getByRole("button", { name: "Put back Name" })).toBeFocused();
    await page.keyboard.press("Enter");
    expect(await readGiven(page)).toEqual([{}]);
    await page.keyboard.press("Tab");
    await expect(givenField(page, "Name")).toBeFocused();
  });
});
