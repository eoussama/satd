import type { Page } from "@playwright/test";

import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";

import { buildGameFiles } from "../../src/test/game.ts";
import { buildModelFiles } from "../../src/test/models.ts";
import { openText, readText } from "./helpers/code.helper.ts";
import { canvasToWindow, property, readSteps, readTextDraws, tool } from "./helpers/document.helper.ts";
import { playGame, removeFolder, writeFolder } from "./helpers/game.helper.ts";
import { groupRow, readNest, readUnits, setNest } from "./helpers/group.helper.ts";
import { command, menuField, menuRow, openMenu } from "./helpers/menu.helper.ts";
import { dropText, editOriginal, makePrefab, prefabNotice, prefabPicker, prefabSection, readParts, savePrefab, sayText } from "./helpers/prefab.helper.ts";
import { openEditor, openRecent, pickFromMenu, readTabs, tab, toast, waitUntilSaved } from "./helpers/project.helper.ts";
import { beginEmpty } from "./helpers/start.helper.ts";
import { readScreen } from "./helpers/stores.helper.ts";
import { clickCanvas, readPlaces, showUnits } from "./helpers/tool.helper.ts";
import { NEVER_VISITED, visitBefore } from "./helpers/visit.helper.ts";



/**
 * @description
 * Hold the last TextDraws of the document to where they are to be. A mouse stands on whole pixels in some browsers, so each is let be a unit off.
 *
 * @param page - The page the editor is on
 * @param places - The name of each, and where it is
 * @returns A promise that settles once they are looked at
 */
async function expectPlaces(page: Page, ...places: ReadonlyArray<readonly [name: string, x: number, y: number]>): Promise<void> {
  const read = (await readPlaces(page)).slice(-places.length).map(place => place.split(" "));

  expect(read.map(([name]) => name)).toEqual(places.map(([name]) => name));
  read.forEach(([, x, y], index) => {
    expect(Math.abs(Number(x) - places[index]![1])).toBeLessThanOrEqual(1);
    expect(Math.abs(Number(y) - places[index]![2])).toBeLessThanOrEqual(1);
  });
}

test.describe("prefabs", () => {
  // From the left: A, then Card with B and C. Each is 40 wide and high, from 20, 200 on, and each is 60 after the one before it.
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
    await setNest(page, "A", { Card: ["B", "C"] });
    await showUnits(page);
  });

  test("are made of a group, put with the tool where the canvas is clicked, and picked beside the toolbox", async ({ page }) => {
    await tool(page, "Prefab").click();
    await expect(prefabPicker(page)).toContainText("A prefab is a group you save once");
    await expect(prefabPicker(page).getByRole("button", { name: "Make a prefab of what is selected" })).toBeDisabled();
    await page.keyboard.press("Escape");

    await makePrefab(page, "Card");
    expect(await readNest(page)).toEqual(["A", "Card/B", "Card/C"]);
    expect(await readUnits(page)).toEqual(["[Card]"]);

    // The one that was made is what the tool puts next.
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("p");
    await expect(page.locator("[data-slot=tool-status]")).toContainText("Click to put Card there.");
    await clickCanvas(page, { x: 300, y: 300 });

    expect(await readNest(page)).toEqual(["A", "Card/B", "Card/C", "Card 2/B2", "Card 2/C2"]);
    expect(await readUnits(page)).toEqual(["[Card 2]"]);
    await expectPlaces(page, ["B2", 300, 300], ["C2", 360, 300]);

    await page.keyboard.press("ControlOrMeta+z");
    expect(await readNest(page)).toEqual(["A", "Card/B", "Card/C"]);

    await page.keyboard.press("p");
    await page.keyboard.press("p");
    await expect(page.getByRole("searchbox", { name: "Search prefabs" })).toBeFocused();
    await page.keyboard.type("car");
    await page.keyboard.press("Enter");
    await expect(prefabPicker(page)).toBeHidden();
    await page.keyboard.press("Enter");

    expect(await readUnits(page)).toEqual(["[Card 2]"]);
  });

  test("are dragged onto the canvas from the toolbox and out of the picker", async ({ page }) => {
    await makePrefab(page, "Card");

    const carry = async (from: ReturnType<typeof tool>, x: number): Promise<void> => {
      const box = (await from.boundingBox())!;
      const end = await canvasToWindow(page, { x, y: 60 });

      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(end.x, end.y, { steps: 8 });
      await expect(page.locator("[data-slot=tool-ghost]")).toHaveText("Card");
      await page.mouse.up();
    };

    await carry(tool(page, "Prefab"), 100);
    await expectPlaces(page, ["B2", 100, 60], ["C2", 160, 60]);

    await tool(page, "Prefab").click();
    await carry(prefabPicker(page).getByRole("button", { name: "Card 2 TextDraws" }), 400);
    await expectPlaces(page, ["B3", 400, 60], ["C3", 460, 60]);
    expect(await readSteps(page)).toBe(4);
  });

  test("are put from the menu of the canvas where that was opened, and by name from the command menu", async ({ page }) => {
    await makePrefab(page, "Card");
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("Escape");

    const place = await canvasToWindow(page, { x: 500, y: 400 });

    await page.mouse.click(place.x, place.y, { button: "right" });
    await page.getByRole("menuitem", { name: "New" }).hover();
    await page.getByRole("menuitem", { name: "Prefab" }).hover();
    await page.getByRole("menuitem", { name: "Card" }).click();

    // The middle of it is where the menu was opened.
    await expectPlaces(page, ["B2", 449, 380], ["C2", 509, 380]);

    await openMenu(page);
    await menuField(page).fill("card");
    await expect(menuRow(page, /^Card,/)).toHaveCount(2);
    await page.keyboard.press("Escape");
    await command(page, "make unique", /^Make unique/);
    expect(await readParts(page)).toEqual(["B: _", "C: _"].map(part => part.replace("_", "hud:radardisc")));
  });

  test("are edited on a tab of their own, and followed at once by every copy but for what was changed on it", async ({ page }) => {
    await makePrefab(page, "Card");
    await command(page, "duplicate", /^Duplicate/);
    await sayText(page, "B2", "hud:arrow");
    await groupRow(page, "Card 2").click();
    await expect(prefabSection(page).getByRole("listitem")).toHaveText(["B2Text"]);

    await editOriginal(page, "Card");
    expect(await readNest(page)).toEqual(["B", "C"]);
    // It is on the screen it was made on, and not on that of a new project.
    expect(await readScreen(page)).toEqual({ width: 640, height: 448 });
    await expect(tab(page, "Card").locator("[data-kind=prefab]")).toBeVisible();

    await sayText(page, "B", "hud:siteM16");
    await sayText(page, "C", "hud:skipicon");
    await waitUntilSaved(page);
    await tab(page, "Untitled").click();

    expect(await readParts(page)).toEqual(["B: hud:siteM16", "C: hud:skipicon", "B: hud:arrow", "C: hud:skipicon"]);

    // It is one step, and the project says that it is behind once that is taken back.
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("ControlOrMeta+z");
    expect(await readParts(page)).toEqual(["B: hud:radardisc", "C: hud:radardisc", "B: hud:arrow", "C: hud:radardisc"]);
    await expect(prefabNotice(page)).toContainText("Card was changed since its copies here.");
    await prefabNotice(page).getByRole("button", { name: "Bring up to date" }).click();
    expect(await readParts(page)).toEqual(["B: hud:siteM16", "C: hud:skipicon", "B: hud:arrow", "C: hud:skipicon"]);
    await expect(prefabNotice(page)).toHaveCount(0);

    await groupRow(page, "Card 2").click();
    await prefabSection(page).getByRole("button", { name: "Put back B2: text" }).click();
    expect((await readParts(page))[2]).toBe("B: hud:siteM16");
    await expect(prefabSection(page)).toContainText("It is as the original, in its own place.");

    await prefabSection(page).getByRole("button", { name: "Make unique" }).click();
    await expect(prefabSection(page)).toHaveCount(0);
    expect(await readParts(page)).toHaveLength(2);
    await expect(groupRow(page, "Card 2").locator("[data-kind=group]")).toBeVisible();
  });

  test("leave what was made one of its own in a copy as it is, whatever is changed in the original around it", async ({ page }) => {
    await setNest(page, { Card: ["A", { Badge: ["B", "C"] }] });
    await makePrefab(page, "Card");
    await page.evaluate("window.__SATD__.document.getState().select([], ['Badge'])");
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("ControlOrMeta+Alt+k");
    await expect(groupRow(page, "Badge").locator("[data-kind=prefab]")).toBeVisible();

    await groupRow(page, "Card").click();
    await editOriginal(page, "Card");
    await sayText(page, "A", "hud:arrow");
    await waitUntilSaved(page);
    await tab(page, "Untitled").click();
    await expect.poll(() => readParts(page)).toEqual(["A: hud:arrow", "B: hud:radardisc", "C: hud:radardisc"]);

    await groupRow(page, "Card").click();
    await prefabSection(page).getByRole("button", { name: "Make unique" }).click();
    expect(await readParts(page)).toEqual(["B: hud:radardisc", "C: hud:radardisc"]);
    await expect(groupRow(page, "Badge").locator("[data-kind=prefab]")).toBeVisible();
  });

  test("are said to be newer in a project that is opened later, which changes nothing before it is asked to", async ({ page }) => {
    await makePrefab(page, "Card");
    await waitUntilSaved(page);
    await editOriginal(page, "Card");
    await tab(page, "Untitled").click({ button: "middle" });
    await sayText(page, "B", "hud:arrow");
    await waitUntilSaved(page);
    await openRecent(page, "Untitled");

    await expect(prefabNotice(page)).toBeVisible();
    expect(await readParts(page)).toEqual(["B: hud:radardisc", "C: hud:radardisc"]);

    await page.reload();
    await expect(prefabNotice(page)).toBeVisible();
    await command(page, "bring every copy", /^Bring every copy up to date/);
    expect(await readParts(page)).toEqual(["B: hud:arrow", "C: hud:radardisc"]);
  });

  test("are not among the projects, and are kept, renamed, deleted and brought back in the picker", async ({ page }) => {
    await makePrefab(page, "Card");
    await waitUntilSaved(page);
    await page.reload();
    await expect(groupRow(page, "Card").locator("[data-kind=prefab]")).toBeVisible();
    await page.getByRole("button", { name: "File", exact: true }).click();
    await page.getByRole("menuitem", { name: "Open recent" }).hover();
    await expect(page.getByRole("menuitem", { name: "No other project" })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");

    await tool(page, "Prefab").click();
    await prefabPicker(page).getByRole("button", { name: "More of Card" }).click();
    await page.getByRole("menuitem", { name: "Rename" }).click();
    await page.getByRole("textbox", { name: "Prefab name" }).fill("Price card");
    await page.keyboard.press("Enter");
    await expect(prefabPicker(page).getByRole("button", { name: "Price card 2 TextDraws" })).toBeVisible();
    await expect(prefabPicker(page).getByRole("button", { name: "More of Price card" })).toBeFocused();

    await page.keyboard.press("Enter");
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
    await expect(toast(page, "Deleted Price card. Its copies are plain groups.")).toBeVisible();
    await expect(groupRow(page, "Card").locator("[data-kind=group]")).toBeVisible();

    await toast(page, "Deleted Price card.").getByRole("button", { name: "Undo" }).click();
    await expect(groupRow(page, "Card").locator("[data-kind=prefab]")).toBeVisible();
  });

  test("are shared as a file and as text, and ask which to keep of one that is there and another", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await makePrefab(page, "Card");
    // The browser of the tests has pickers that no test can answer, so the file is downloaded.
    await page.evaluate("delete window.showSaveFilePicker");
    await tool(page, "Prefab").click();
    await prefabPicker(page).getByRole("button", { name: "More of Card" }).click();

    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("menuitem", { name: "Save to a file" }).click()]);

    expect(download.suggestedFilename()).toBe("Card.tdp");

    const text = await readFile(await download.path(), "utf8");

    await prefabPicker(page).getByRole("button", { name: "More of Card" }).click();
    await page.getByRole("menuitem", { name: "Copy as text" }).click();
    await expect(toast(page, "Copied Card as text.")).toBeVisible();
    expect(await page.evaluate("navigator.clipboard.readText()")).toBe(text);

    // Someone else has none of it.
    const other = await context.browser()!.newContext();
    const page2 = await other.newPage();

    await openEditor(page2);
    await dropText(page2, "Card.tdp", text);
    await expect(toast(page2, "Card is among your prefabs.")).toBeVisible();
    expect(await readTabs(page2)).toEqual(["Untitled"]);
    await toast(page2, "Card is among your prefabs.").getByRole("button", { name: "Show" }).click();
    await expect(prefabPicker(page2).getByRole("button", { name: "Card 2 TextDraws" })).toBeVisible();
    await other.close();

    // The first has gone on with it meanwhile, and pastes the one from before.
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await groupRow(page, "Card").click();
    await editOriginal(page, "Card");
    await sayText(page, "B", "hud:arrow");
    await waitUntilSaved(page);
    await tab(page, "Untitled").click();
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("ControlOrMeta+v");
    await expect(page.getByRole("alertdialog", { name: "Which Card do you want to keep?" })).toBeVisible();
    await page.getByRole("button", { name: "Take the other" }).click();
    await expect.poll(async () => readParts(page)).toEqual(["B: hud:radardisc", "C: hud:radardisc"]);
  });

  test("go to another browser and back with the screen they were made on, and no copy says that it is behind for that", async ({ page, context }) => {
    await makePrefab(page, "Card");

    const other = await context.browser()!.newContext({ storageState: NEVER_VISITED });
    const page2 = await other.newPage();

    await visitBefore(page2);
    await openEditor(page2);
    await dropText(page2, "Card.tdp", await savePrefab(page, "Card"));
    await expect(toast(page2, "Card is among your prefabs.")).toBeVisible();
    await page2.getByRole("application", { name: "Canvas" }).focus();
    await page2.keyboard.press("p");
    await page2.keyboard.press("Enter");
    await editOriginal(page2, "Card");
    expect(await readScreen(page2)).toEqual({ width: 640, height: 448 });

    await sayText(page2, "B", "hud:arrow");
    await waitUntilSaved(page2);
    await tab(page2, "Untitled").click();
    await expect.poll(async () => readParts(page2)).toEqual(["B: hud:arrow", "C: hud:radardisc"]);

    // The first has the original open as the other version of it comes back, and then the project of the other with a copy of that.
    await editOriginal(page, "Card");
    await dropText(page, "Card.tdp", await savePrefab(page2, "Card"));
    await page.getByRole("button", { name: "Take the other" }).click();
    await expect(toast(page, "Card is now as Card.tdp has it.")).toBeVisible();
    await waitUntilSaved(page);
    await page2.evaluate("delete window.showSaveFilePicker");

    const [download] = await Promise.all([page2.waitForEvent("download"), page2.keyboard.press("ControlOrMeta+s")]);

    await dropText(page, "Theirs.satd.json", await readFile(await download.path(), "utf8"));
    await expect.poll(async () => readTabs(page)).toHaveLength(3);
    expect(await readParts(page)).toEqual(["B: hud:arrow", "C: hud:radardisc"]);
    await groupRow(page, "Card").click();
    await expect(prefabSection(page)).toContainText("It is as the original, in its own place.");
    await expect(prefabNotice(page)).toHaveCount(0);

    await tab(page, "Untitled").first().click();
    expect(await readParts(page)).toEqual(["B: hud:arrow", "C: hud:radardisc"]);
    await expect(prefabNotice(page)).toHaveCount(0);
    await other.close();
  });

  test("are as they were again right after another version was taken, with the copies that followed it, open or not", async ({ page }) => {
    await makePrefab(page, "Card");
    await waitUntilSaved(page);

    const other = (await savePrefab(page, "Card")).replaceAll("hud:radardisc", "hud:arrow");

    for (const isOpen of [false, true]) {
      if (isOpen) {
        await editOriginal(page, "Card");
        await tab(page, "Untitled").click();
      }

      await dropText(page, "Card.tdp", other);
      await expect(page.getByRole("alertdialog")).toContainText("You can undo that right after.");
      await page.getByRole("button", { name: "Take the other" }).click();
      await expect.poll(async () => readParts(page)).toEqual(["B: hud:arrow", "C: hud:arrow"]);

      await toast(page, "Card is now as Card.tdp has it.").getByRole("button", { name: "Undo" }).click();
      await expect.poll(async () => readParts(page)).toEqual(["B: hud:radardisc", "C: hud:radardisc"]);
      await expect(toast(page, "Card is now as Card.tdp has it.")).toHaveCount(0);
      await expect(prefabNotice(page)).toHaveCount(0);
    }

    await waitUntilSaved(page);
    await openEditor(page);
    await expect.poll(async () => readParts(page)).toEqual(["B: hud:radardisc", "C: hud:radardisc"]);
  });

  test("are refused from a file that is odd, and leave what is said of them in the window whatever they are called", async ({ page }) => {
    await makePrefab(page, "Card");

    const text = await savePrefab(page, "Card");
    const { prefabs: [entry] } = JSON.parse(text) as { readonly prefabs: ReadonlyArray<{ readonly document: object; readonly editor: { readonly prefab: object } }> };

    await dropText(page, "Odd.tdp", JSON.stringify({ version: 1, prefabs: [{ ...entry, editor: { ...entry!.editor, prefab: { ...entry!.editor.prefab, version: 9e15 } } }] }));
    await expect(toast(page, "No prefab was taken from Odd.tdp.")).toBeVisible();
    await toast(page, "No prefab was taken from Odd.tdp.").getByRole("button", { name: "Dismiss" }).click();

    await dropText(page, "Long.tdp", JSON.stringify({ version: 1, prefabs: [{ ...entry, id: "long", document: { ...entry!.document, name: "Long ".repeat(9999) } }] }));
    await expect(toast(page, "Long Long")).toBeInViewport({ ratio: 1 });
    await toast(page, "Long Long").getByRole("button", { name: "Dismiss" }).click();
    await expect(toast(page, "Long Long")).toHaveCount(0);
  });

  test("are followed in another window of the editor", async ({ page, context }) => {
    await makePrefab(page, "Card");
    await waitUntilSaved(page);

    const page2 = await context.newPage();

    await page2.goto("/");
    await page2.getByRole("button", { name: "New project" }).last().click().catch(() => {});
    await beginEmpty(page2);
    await expect(tool(page2, "Prefab")).toBeVisible();
    await tool(page2, "Prefab").click();
    await prefabPicker(page2).getByRole("button", { name: "More of Card" }).click();
    await page2.getByRole("menuitem", { name: "Edit the original" }).click();
    await expect(tab(page2, "Card")).toHaveAttribute("aria-selected", "true");
    await sayText(page2, "B", "hud:arrow");

    await expect.poll(async () => readParts(page)).toEqual(["B: hud:arrow", "C: hud:radardisc"]);
    expect(await readSteps(page)).toBe(3);
  });

  test("keep the copies on what is renamed in the original, as its name is typed over in the text", async ({ page }) => {
    await makePrefab(page, "Card");
    await editOriginal(page, "Card");
    await (await openText(page)).getByText("B", { exact: true }).click();
    await page.keyboard.press("End");
    await page.keyboard.press("Home");
    await page.keyboard.type("Big");
    await expect.poll(async () => readText(page)).toContain("id: \"B\";");
    expect(await readNest(page)).toEqual(["BigB", "C"]);

    await sayText(page, "BigB", "hud:arrow");
    await waitUntilSaved(page);
    await tab(page, "Untitled").click();
    expect(await readParts(page)).toEqual(["B: hud:arrow", "C: hud:radardisc"]);
  });

  test("are changed by typing in the text, where the caret stays as what is their own is written over it", async ({ page }) => {
    await makePrefab(page, "Card");
    await (await openText(page)).locator(".cm-line").filter({ hasText: "part: \"B\";" }).click();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("color: #ff8000;");
    await expect.poll(async () => readText(page)).toContain("color: #ff8000;");

    const { own, color } = (await readTextDraws(page)).find(({ name }) => name === "B")!;

    expect([own, color]).toEqual([["color"], 0xFF8000FF]);
    await page.keyboard.press("ControlOrMeta+z");
    await expect.poll(async () => (await readTextDraws(page)).find(({ name }) => name === "B")!.own).toBeUndefined();
  });

  test("are typed in at two places of the text at once, and over which part something is, each letter where its caret is", async ({ page }) => {
    await makePrefab(page, "Card");

    const lines = (await openText(page)).locator(".cm-line");
    const texts = lines.filter({ hasText: "text: \"hud:radardisc\";" });
    const read = async (kind: string): Promise<Array<string>> => (await readText(page)).split("\n").map(line => line.trim()).filter(line => line.startsWith(kind));

    // The last two are those of the copy. Each has its own said over it with the first number that is typed.
    await texts.nth(1).click();
    await page.keyboard.press("End");
    await texts.nth(2).click({ modifiers: ["ControlOrMeta"], position: { x: 300, y: 8 } });
    await page.keyboard.type(" shadow: 3; outline: 1;");
    await expect.poll(async () => (await readTextDraws(page)).map(({ own }) => own)).toEqual([undefined, ["shadow", "outline"], ["shadow", "outline"]]);
    expect(await read("text:")).toEqual(["text: \"hud:radardisc\";", ...Array.from({ length: 2 }).fill("text: \"hud:radardisc\"; shadow: 3; outline: 1;")]);

    // On the way to C2 it is C, which the other one is.
    await lines.filter({ hasText: "part: \"B\";" }).click();
    await page.keyboard.press("End");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Backspace");
    await page.keyboard.type("C2", { delay: 50 });
    expect(await read("part:")).toEqual(["part: \"C2\";", "part: \"C\";"]);
    // Nothing is offered for the name of a part, however long it takes to type: the arrow leaves the line, and goes through no list.
    await page.waitForTimeout(400);
    await expect(page.locator(".cm-tooltip-autocomplete")).toHaveCount(0);
    await page.keyboard.press("ArrowDown");
    await expect.poll(async () => read("prefab-without:")).toEqual(["prefab-without: \"B\";"]);

    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    await page.keyboard.type("B");
    await page.keyboard.press("ArrowDown");
    await expect.poll(async () => read("prefab-without:")).toEqual([]);
    expect(await read("part:")).toEqual(["part: \"B\";", "part: \"C\";"]);
  });

  test("are drawn in the picker as the game draws them where its files are known", async ({ page }) => {
    const game = await writeFolder(new Map([...buildGameFiles(), ...buildModelFiles()]));

    await playGame(page, game);
    await page.evaluate("window.__SATD__.document.getState().change('Fill', document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, text: 'LD_TEST:chit' })) }))");
    await makePrefab(page, "Card");
    await tool(page, "Prefab").click();

    // The picture has red squares, and an outline has none.
    await expect.poll(async () => page.evaluate<boolean>(`(() => {
      const element = document.querySelector("[data-slot=prefab-item] canvas");
      const { data } = element.getContext("2d").getImageData(0, 0, element.width, element.height);

      return Array.from({ length: data.length / 4 }, (_, index) => data.slice(index * 4, index * 4 + 4)).some(([red, green, blue]) => red > 140 && green < 60 && blue < 60);
    })()`)).toBe(true);
    await expect(prefabPicker(page).locator("[data-slot=prefab-item] canvas")).toHaveCSS("width", "96px");
    await removeFolder(game);
  });

  test("have a file and a menu of their own while one is on", async ({ page }) => {
    await makePrefab(page, "Card");
    await editOriginal(page, "Card");
    await waitUntilSaved(page);
    await page.reload();
    await expect(tab(page, "Card").locator("[data-kind=prefab]")).toBeVisible();
    await expect(tab(page, "Card")).toHaveAttribute("aria-selected", "true");
    await page.evaluate("delete window.showSaveFilePicker");

    const [download] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("ControlOrMeta+s")]);

    expect(download.suggestedFilename()).toBe("Card.tdp");

    await tool(page, "Prefab").click();
    await expect(prefabPicker(page).getByRole("button", { name: "Card Cannot be in itself" })).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Escape");
    await pickFromMenu(page, "Delete prefab");
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
    await expect.poll(async () => readTabs(page)).toEqual(["Untitled"]);
    await expect(groupRow(page, "Card").locator("[data-kind=group]")).toBeVisible();
    await expect(property(page, "Group name")).toHaveCount(0);
  });
});
