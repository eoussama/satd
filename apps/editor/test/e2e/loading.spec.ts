import type { Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { codeField, openText, readCode, TEXT_FIELD } from "./helpers/code.helper.ts";
import { addTextDraw, readTextDraws } from "./helpers/document.helper.ts";
import { openEditor, openSettings, toast, waitUntilSaved } from "./helpers/project.helper.ts";
import { goToStep, NEVER_VISITED, VISITED, visitFirst } from "./helpers/visit.helper.ts";



/**
 * @description
 * The files of what the sections of the settings show, which is one of the parts that are not loaded with the editor
 */
const SETTINGS_FILE = "**/assets/SettingsSection-*.js";

/**
 * @description
 * The files of the text of the document: what keeps the text, and the field it shows in
 */
const TEXT_FILES = /\/assets\/(?:sync\.helper|SheetField)-[^/]+\.js$/;

/**
 * @description
 * The file by which the editor tells whether the server answers, and which version it has
 */
const WORKER_FILE = "**/sw.js";

/**
 * @description
 * Open the settings without waiting for what they show
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once they were asked for
 */
async function askForSettings(page: Page): Promise<void> {
  await page.keyboard.press("ControlOrMeta+Comma");
}

/**
 * @description
 * Keep a file of the editor on its way, as on a slow line
 *
 * @param page - The page the editor is to be opened on
 * @param name - What the file is called, without what tells its version
 * @returns A promise that settles with what lets the file arrive
 */
async function holdFile(page: Page, name: string): Promise<() => void> {
  let arrive: () => void = () => {};
  const held = new Promise<void>(resolve => void (arrive = resolve));

  await page.route(`**/assets/${name}-*.js`, async (route) => {
    await held;
    await route.continue();
  });

  return arrive;
}

/**
 * @description
 * Tell whether the browser asks again for a file of the page that could not be had once. Chrome does. Firefox and Safari go on with what they heard first,
 * and what the editor says there is tested by itself.
 *
 * @param page - The page the editor is on
 * @returns A promise that settles with true if it does, and with false otherwise
 */
async function asksAgain(page: Page): Promise<boolean> {
  let asked = 0;

  await page.route("**/again.js", async route => asked++ === 0 ? route.abort() : route.fulfill({ contentType: "text/javascript", body: "export {};" }));

  return page.evaluate<boolean>("import('/again.js').catch(() => import('/again.js')).then(() => true, () => false)");
}

test.describe("the parts of the editor that show only once they are opened", () => {
  test("are loaded once the editor shows and has nothing else to do, and open at once from then on", async ({ page }) => {
    const loaded = new Set<string>();

    page.on("response", response => loaded.add(/assets\/(\w+(?:\.\w+)?)-/.exec(response.url())?.[1] ?? ""));
    await openEditor(page);

    // What draws the settings, the models, the text and the exports, each of which nobody has opened.
    await expect.poll(() => ["SettingsSection", "ModelBrowser", "SheetField", "PawnExport", "PictureExport", "CustomModels"].filter(part => !loaded.has(part))).toEqual([]);

    // Whatever they are loaded with is in place by then too.
    await page.waitForLoadState("networkidle");
    await page.route("**/assets/*.js", async route => route.abort());

    // In the very frame the dialog comes in with, what it shows is in it.
    const isThere = await page.evaluate<boolean>(`new Promise((resolve) => {
      new MutationObserver((_, observer) => {
        const dialog = document.querySelector("[data-slot=dialog-content]");

        if (dialog !== null) {
          observer.disconnect();
          resolve(dialog.querySelector("input[aria-label='Search commands']") !== null);
        }
      }).observe(document.body, { childList: true, subtree: true });

      window.dispatchEvent(new KeyboardEvent("keydown", { key: ",", code: "Comma", ctrlKey: true, bubbles: true }));
    })`);

    expect(isThere).toBe(true);
    await page.keyboard.press("Escape");
    await openText(page);
  });

  test("have their dialog open at once on a slow line, and take the focus as they arrive", async ({ page }) => {
    const arrive = await holdFile(page, "PawnExport");

    await openEditor(page);
    await addTextDraw(page);
    await page.keyboard.press("ControlOrMeta+e");

    const dialog = page.getByRole("dialog", { name: "Export to Pawn" });

    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Loading")).toBeVisible();
    arrive();
    await expect(dialog.getByRole("button", { name: "Copy" })).toBeFocused();
    await expect(dialog.getByText("Loading")).toHaveCount(0);
  });

  test("have the keys from the very moment they open, before the browser tells of the next one, and give them back as they close", async ({ page }) => {
    // What each holds is still on its way as it opens.
    await page.route(/\/assets\/(?:PawnImport|CodeField|MenuPanel|SettingsSection|PawnExport|PlayView)-[^/]+\.js$/, async () => {});
    await openEditor(page);
    await page.getByRole("application", { name: "Canvas" }).focus();

    // All of it is done in one go: neither a frame nor another key comes in between.
    const pressAt = async (key: string, isHeld: boolean = false): Promise<string> => page.evaluate(`(async () => {
      document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "${key}", code: "${key}", ctrlKey: ${isHeld}, bubbles: true, cancelable: true }));

      for (let turn = 0; turn < 50; turn++) {
        await null;
      }

      const dialog = document.activeElement.closest("[role=dialog]");

      return dialog === null ? document.activeElement.getAttribute("aria-label") : "in " + document.getElementById(dialog.getAttribute("aria-labelledby"))?.textContent;
    })()`);

    for (const [key, title] of [["k", "Command menu"], ["i", "Import from Pawn"], [",", "Settings"], ["e", "Export to Pawn"], ["Enter", "Preview"]] as const) {
      expect(await pressAt(key, true)).toBe(`in ${title}`);
      expect(await pressAt("Escape")).toBe("Canvas");
      await expect(page.getByRole("dialog")).toHaveCount(0);
    }
  });

  test("have the keys as well where a menu opened them, which closes a moment later and gave the focus back to its button", async ({ page }) => {
    await openEditor(page);
    await addTextDraw(page, "Box");

    const area = page.getByRole("dialog").getByRole("slider", { name: "Saturation and brightness" });

    // The second time there is nothing left to load.
    for (let time = 0; time < 2; time++) {
      await page.getByRole("button", { name: "Edit", exact: true }).click();
      await page.getByRole("menuitem", { name: /^Change box color/ }).click();
      await expect(page.getByRole("menu")).toHaveCount(0);
      await expect(area).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
    }
  });

  test("have the picker of a color open at once on a slow line, and give its keys to the area of it as that arrives", async ({ page }) => {
    const arrive = await holdFile(page, "ColorPicker");

    await openEditor(page);
    await addTextDraw(page);
    await page.getByRole("button", { name: "Pick the color", exact: true }).click();

    const picker = page.getByRole("dialog", { name: "Color" });

    await expect(picker.getByText("Loading")).toBeFocused();
    arrive();
    await expect(picker.getByRole("slider", { name: "Saturation and brightness" })).toBeFocused();
    await expect(picker.getByText("Loading")).toHaveCount(0);
  });

  test("have the field of the import take what is typed and pasted before they arrive, and go on where the caret is", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);

    const [arrive, arriveLast] = [await holdFile(page, "PawnImport"), await holdFile(page, "CodeField")];

    await openEditor(page);
    await page.evaluate(`navigator.clipboard.writeText("Here is it:\\n\\n\`\`\`pawn\\na = TextDrawCreate(1.0, 2.0, \\u201CHi\\u201D);\\n\`\`\`\\n")`);
    await page.keyboard.press("ControlOrMeta+i");

    const dialog = page.getByRole("dialog", { name: "Import from Pawn" });
    const field = dialog.getByRole("textbox", { name: "Pawn code" });

    await expect(field).toBeFocused();
    await page.keyboard.type("// Mine\n");
    await page.keyboard.press("ControlOrMeta+v");
    await expect(field).toHaveValue("// Mine\na = TextDrawCreate(1.0, 2.0, \"Hi\");\n");

    // What the dialog holds is there before the editor of code is, whose place the same field stands in.
    arrive();
    await expect(dialog.getByRole("button", { name: "Add to the document" })).toBeEnabled();
    await expect(field).toBeFocused();
    await page.keyboard.type("TextDrawFont(a, 3);");
    await page.keyboard.press("ArrowLeft");
    arriveLast();
    await expect(dialog.locator(".cm-editor")).toBeVisible();
    await expect(field).toBeFocused();
    await page.keyboard.type(" // Pricedown");
    await expect.poll(async () => readCode(dialog)).toBe("// Mine\na = TextDrawCreate(1.0, 2.0, \"Hi\");\nTextDrawFont(a, 3) // Pricedown;");
    await dialog.getByRole("button", { name: "Add to the document" }).click();
    expect(await readTextDraws(page)).toMatchObject([{ name: "a", text: "Hi", font: 3 }]);
  });

  test("have the search of a picker take what is typed before they arrive, which runs no shortcut, and go on with it", async ({ page }) => {
    const [arriveModels, arriveSprites] = [await holdFile(page, "ModelBrowser"), await holdFile(page, "SpriteShelves")];
    const picker = page.locator("[data-slot=tool-picker]");

    await openEditor(page);
    await page.keyboard.type("mm");
    await page.keyboard.type("bvtsultan");
    await expect(picker.getByRole("searchbox", { name: "Search models" })).toHaveValue("bvtsultan");
    await expect(picker.getByText("Loading")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(picker.getByRole("searchbox")).toHaveValue("");
    await page.keyboard.type("sultan");
    await page.keyboard.press("Enter");
    arriveModels();
    await expect(picker).toHaveCount(0);
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await readTextDraws(page)).map(({ preview }) => preview.model)).toEqual([560]);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await page.keyboard.type("ss");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.type("beat:");
    await expect(picker.getByRole("searchbox", { name: "Search sprites" })).toHaveValue("beat:");
    arriveSprites();
    await expect(picker.locator("[data-slot=sprite-names]")).toBeVisible();
    await expect(picker.getByRole("searchbox")).toBeFocused();
    await page.keyboard.type("cross");
    await expect(picker.getByRole("searchbox")).toHaveValue("beat:cross");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await readTextDraws(page)).at(-1)?.text).toBe("LD_BEAT:cross");
  });

  test("have the arrow keys and Enter go through what a picker lists though they came before it", async ({ page }) => {
    const arrive = await holdFile(page, "SpriteShelves");
    const picker = page.locator("[data-slot=tool-picker]");

    await openEditor(page);
    await page.keyboard.type("ss");

    for (const key of ["ArrowDown", "ArrowDown", "ArrowDown", "ArrowUp", "Enter"]) {
      await page.keyboard.press(key);
    }

    arrive();
    await expect(picker).toHaveCount(0);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await readTextDraws(page))[0]?.text).toBe("hud:radarRingPlane");
  });

  test("have each key that came before a picker do what it would have done, those after the Enter that picks as well", async ({ page }) => {
    const arrive = await holdFile(page, "SpriteShelves");
    const picker = page.locator("[data-slot=tool-picker]");

    await openEditor(page);
    await page.keyboard.type("ssbeat:cross");

    // The first picks it, and the second is for the canvas by then, where it puts it in the middle.
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect(picker.getByRole("searchbox")).toHaveValue("beat:cross");
    expect(await readTextDraws(page)).toEqual([]);
    arrive();
    await expect.poll(async () => (await readTextDraws(page)).map(({ text }) => text)).toEqual(["LD_BEAT:cross"]);
    await expect(picker).toHaveCount(0);
  });

  test("have what comes after a pick wait for it, shortcuts and the Escape that leaves a field as well, and do each of it in its turn", async ({ page }) => {
    const arrive = await holdFile(page, "SpriteShelves");

    await openEditor(page);
    await addTextDraw(page);
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.type("ssbeat:cross");

    // It is picked, put on the canvas and duplicated. Then a text is made and typed, with a letter put in before the last one.
    for (const key of ["Enter", "Enter", "Escape", "ControlOrMeta+d", "t", "Enter", "h", "o", "ArrowLeft", "i", "Escape"]) {
      await page.keyboard.press(key);
    }

    expect(await readTextDraws(page)).toHaveLength(1);
    arrive();
    await expect.poll(async () => (await readTextDraws(page)).slice(1).map(({ text }) => text)).toEqual(["LD_BEAT:cross", "LD_BEAT:cross", "hio"]);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
  });

  test("keep the Tab key in a picker that is on its way, where it went to the tabs and Enter made a new project, and go on with it from there", async ({ page }) => {
    const arrive = await holdFile(page, "SpriteShelves");
    const picker = page.getByRole("dialog", { name: "Pick a sprite" });

    await openEditor(page);
    await page.keyboard.type("ssbeat:");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    arrive();
    await expect(picker).toHaveCount(0);
    await expect(page.getByRole("tablist", { name: "Open projects" }).getByRole("tab")).toHaveCount(1);
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await readTextDraws(page)).map(({ text }) => text)).toEqual(["LD_BEAT:chit"]);
  });

  test("leave the keys to the command menu where it was opened over what is on its way", async ({ page }) => {
    const [arriveSprites, arriveCode] = [await holdFile(page, "SpriteShelves"), await holdFile(page, "CodeField")];
    const menu = page.getByRole("dialog", { name: "Command menu" }).getByRole("combobox");

    await openEditor(page);
    await page.keyboard.type("ss");
    await page.keyboard.press("ControlOrMeta+k");
    await page.keyboard.type("gr");
    arriveSprites();
    await expect(page.locator("[data-slot=sprite-names]")).toHaveCount(1);
    await page.keyboard.type("id");
    await expect(menu).toHaveValue("grid");
    await expect(menu).toBeFocused();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");

    await page.keyboard.press("ControlOrMeta+i");
    await page.keyboard.press("ControlOrMeta+k");
    await page.keyboard.type("gr");
    arriveCode();
    await expect(page.locator("[data-slot=code-field]")).toHaveCount(1);
    await page.keyboard.type("id");
    await expect(menu).toHaveValue("grid");
  });

  test("have the keys pressed in a dialog before what it shows pressed on that, once it is there", async ({ page }) => {
    const arrive = await holdFile(page, "PlayView");
    const dialog = page.getByRole("dialog", { name: "Preview" });

    await openEditor(page);
    await page.keyboard.press("ControlOrMeta+Enter");
    await expect(dialog.getByText("Loading")).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    arrive();
    await expect(dialog.getByRole("switch", { name: "HUD" })).toBeFocused();
    await expect(dialog.getByRole("switch", { name: "HUD" })).toHaveAttribute("aria-checked", "true");
  });

  test("have the command menu do all that was typed and pressed before it, in the levels it opens as well", async ({ page }) => {
    const arrive = await holdFile(page, "MenuPanel");

    await openEditor(page);
    await page.keyboard.press("ControlOrMeta+k");
    await page.keyboard.type("background");
    await page.keyboard.press("Enter");
    await page.keyboard.type("whitee");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Enter");
    arrive();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("combobox", { name: "Background" })).toHaveText("White");
    await expect(page.locator("[data-slot=tool-status]")).toHaveCount(0);
  });

  test("have the numbers of a grid take what is typed for them before they are asked for, and give up on them with Escape", async ({ page }) => {
    const arrive = await holdFile(page, "RepeatPopover");
    const popover = page.getByRole("dialog", { name: "Repeat in a grid" });

    await openEditor(page);
    await addTextDraw(page);
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("ControlOrMeta+Shift+d");
    await page.keyboard.type("bv");
    await page.keyboard.press("Escape");

    // From here on the keys are the canvas's again.
    await page.keyboard.press("b");
    await expect(page.locator("[data-tool=box]")).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("v");
    await page.keyboard.press("ControlOrMeta+Shift+d");
    await page.keyboard.type("2");
    await page.keyboard.press("Tab");
    await page.keyboard.type("5");
    await page.keyboard.press("Enter");
    await expect(popover).toHaveCount(0);
    arrive();
    await expect(popover.getByRole("spinbutton", { name: "Columns" })).toHaveValue("2");
    await expect(popover.getByRole("spinbutton", { name: "Rows" })).toHaveValue("5");
    await expect(popover.getByRole("spinbutton", { name: "Rows" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(popover).toHaveCount(0);
    expect(await readTextDraws(page)).toHaveLength(10);
  });

  test("have an undo for a grid that is on its way wait for it, where it took back what was done before", async ({ page }) => {
    const arrive = await holdFile(page, "RepeatPopover");

    await openEditor(page);
    await addTextDraw(page);
    await page.getByRole("application", { name: "Canvas" }).focus();

    for (const key of ["ControlOrMeta+Shift+d", "3", "Enter", "Enter", "ControlOrMeta+z", "ControlOrMeta+Shift+d", "2", "Tab", "1", "Enter", "Enter"]) {
      await page.keyboard.press(key);
    }

    expect(await readTextDraws(page)).toHaveLength(1);
    arrive();
    await expect.poll(async () => (await readTextDraws(page)).length).toBe(2);
  });

  test("open the grid once for a double click on its button while it is on its way, and not at all once something else is pressed", async ({ page }) => {
    const arrive = await holdFile(page, "RepeatPopover");
    const popover = page.getByRole("dialog", { name: "Repeat in a grid" });
    const button = page.locator("[data-slot=selection-head]").getByRole("button", { name: "Repeat in a grid" });
    const canvas = page.getByRole("application", { name: "Canvas" });

    await openEditor(page);
    await addTextDraw(page);
    await button.click();
    await canvas.click({ position: { x: 60, y: 200 } });
    await page.keyboard.press("b");
    await expect(page.locator("[data-tool=box]")).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("v");
    await page.keyboard.press("ControlOrMeta+a");
    await button.dblclick();
    await page.keyboard.type("4");
    await expect(page.locator("[data-slot=tool-status]")).toHaveCount(0);
    arrive();
    await expect(popover.getByRole("spinbutton", { name: "Columns" })).toHaveValue("4");
    await canvas.click({ position: { x: 60, y: 200 } });
    await expect(popover).toHaveCount(0);
    expect(await readTextDraws(page)).toHaveLength(12);
  });

  test("leave the keys to the canvas as soon as a picker closes, on a computer far too slow for it to be gone by then", async ({ page }) => {
    await openEditor(page);
    await page.waitForLoadState("networkidle");

    const session = await page.context().newCDPSession(page);

    await session.send("Emulation.setCPUThrottlingRate", { rate: 20 });
    await page.keyboard.type("ss");
    await page.keyboard.press("Escape");
    await page.keyboard.press("b");
    await expect(page.locator("[data-tool=box]")).toHaveAttribute("aria-pressed", "true", { timeout: 15_000 });
    await page.keyboard.type("ssbeat:cross");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await readTextDraws(page)).map(({ text }) => text), { timeout: 15_000 }).toEqual(["LD_BEAT:cross"]);
  });

  test("say that a picker could not be loaded, and do not do afterward what was pressed for it", async ({ page }) => {
    await page.route("**/assets/ModelBrowser-*.js", async route => route.abort());
    await page.route(WORKER_FILE, async route => route.abort());
    await openEditor(page);
    await page.keyboard.type("mm");

    const picker = page.locator("[data-slot=tool-picker]");
    const field = picker.getByRole("searchbox", { name: "Search models" });

    await page.keyboard.type("sultan");
    await page.keyboard.press("Enter");
    await expect(picker.getByRole("alert")).toHaveText(/^The models could not be loaded\./);
    await expect(field).toHaveValue("sultan");
    await expect(field).toBeEditable();

    // Nor what is pressed while it says so.
    await page.keyboard.press("Enter");
    await expect(field).toBeEditable();
    test.skip(!await asksAgain(page), "This browser asks for a file once");
    await page.unroute("**/assets/ModelBrowser-*.js");
    await page.unroute(WORKER_FILE);
    await picker.getByRole("button", { name: "Try again" }).click();
    await expect(picker.getByRole("button", { name: "Sultan 560" })).toBeVisible();
    expect(await readTextDraws(page)).toEqual([]);
  });

  test("say that they could not be loaded with no network, and are there once it is back", async ({ page }) => {
    await page.route(SETTINGS_FILE, async route => route.abort());
    await page.route(WORKER_FILE, async route => route.abort());
    await openEditor(page);
    test.skip(!await asksAgain(page), "This browser asks for a file once");
    await askForSettings(page);

    const dialog = page.getByRole("dialog", { name: "Settings" });

    await expect(dialog.getByRole("alert")).toHaveText(/^The settings could not be loaded\. Check the connection and try again\./);
    await page.unroute(SETTINGS_FILE);
    await page.unroute(WORKER_FILE);
    await dialog.getByRole("button", { name: "Try again" }).click();
    await expect(dialog.getByRole("textbox", { name: "Search commands" })).toBeVisible();
  });

  test("lose no letter that is typed for the text of the document while it is on its way, and run none of them as a shortcut", async ({ page }) => {
    let arrive: () => void = () => {};
    const held = new Promise<void>(resolve => void (arrive = resolve));

    await page.route(TEXT_FILES, async (route) => {
      await held;
      await route.continue();
    });
    await openEditor(page);
    await page.keyboard.press("ControlOrMeta+j");
    await page.keyboard.type("tbsm {}", { delay: 0 });
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("textbox", { name: TEXT_FIELD })).toHaveValue("tbsm {}");
    await expect(page.locator("[data-slot=tool-status]")).toHaveCount(0);

    arrive();
    await expect(codeField(page, TEXT_FIELD)).toContainText("tbsm {}");
    await expect(codeField(page, TEXT_FIELD)).toBeFocused();
    // It goes on where the caret is, which is between the braces.
    await page.keyboard.type(" text: \"Hi\"");
    await expect.poll(async () => (await readTextDraws(page)).map(({ name, text }) => [name, text])).toEqual([["tbsm", "Hi"]]);
    await expect(codeField(page, TEXT_FIELD)).toContainText("tbsm { text: \"Hi\"");
  });

  test("have what was typed for the text before its field was there come into it, though the keys went elsewhere since", async ({ page }) => {
    let arrive: () => void = () => {};
    const held = new Promise<void>(resolve => void (arrive = resolve));

    await page.route(TEXT_FILES, async (route) => {
      await held;
      await route.continue();
    });
    await openEditor(page);
    await page.keyboard.press("ControlOrMeta+j");
    await page.keyboard.type("one {}");
    await page.keyboard.press("Escape");
    await page.keyboard.press("b");
    await expect(page.locator("[data-tool=box]")).toHaveAttribute("aria-pressed", "true");
    arrive();
    await expect.poll(async () => (await readTextDraws(page)).map(({ name }) => name)).toEqual(["one"]);
    await expect(codeField(page, TEXT_FIELD)).toContainText("one {}");
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
  });

  test("have the text of the document in its panel once the network is back, and say only there that it was missing", async ({ page }) => {
    await page.route(TEXT_FILES, async route => route.abort());
    await page.route(WORKER_FILE, async route => route.abort());
    await openEditor(page);
    test.skip(!await asksAgain(page), "This browser asks for a file once");
    await addTextDraw(page);
    await page.keyboard.press("ControlOrMeta+j");
    await expect(page.getByRole("alert")).toHaveText(/^The text could not be loaded\. Check the connection and try again\./);
    await page.unroute(TEXT_FILES);
    await page.unroute(WORKER_FILE);
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(codeField(page, TEXT_FIELD)).toContainText("text: \"TextDraw\";");
    await expect(page.getByRole("alert")).toHaveCount(0);
  });

  test("say that the editor has to be reloaded where the browser does not ask for them again", async ({ page }) => {
    // Safari and Firefox go on with what they heard the first time. Chromium does ask, and is told the same here.
    await page.route(SETTINGS_FILE, async route => route.abort());
    await page.route(WORKER_FILE, async route => route.abort());
    await openEditor(page);
    await addTextDraw(page);
    await askForSettings(page);

    const dialog = page.getByRole("dialog", { name: "Settings" });

    await expect(dialog.getByRole("button", { name: "Try again" })).toBeVisible();
    await page.unroute(WORKER_FILE);
    await dialog.getByRole("button", { name: "Try again" }).click();
    await expect(dialog.getByRole("alert")).toHaveText(/^The settings could not be loaded\. Reload SATD to try again: your project is kept\./);
    await page.unroute(SETTINGS_FILE);
    await dialog.getByRole("button", { name: "Reload" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("status")).toHaveText("1 TextDraw");
    await expect((await openSettings(page)).getByRole("textbox", { name: "Search commands" })).toBeVisible();
  });

  test("say that the editor was updated once a new version took their place, and reload into it with nothing lost", async ({ page }) => {
    // What a server that has another version answers: the files of this one are gone, and its worker lists others.
    await page.route(SETTINGS_FILE, async route => route.fulfill({ status: 404, body: "Not found" }));
    await page.route(WORKER_FILE, async route => route.fulfill({ contentType: "text/javascript", body: "const URLS = [\"./assets/index-another.js\"];" }));
    await openEditor(page);
    await addTextDraw(page);
    await askForSettings(page);

    const dialog = page.getByRole("dialog", { name: "Settings" });

    await expect(dialog.getByRole("alert")).toHaveText(/^The settings could not be loaded\. SATD was updated since this window was opened\. Reload to go on in the new version: your project is kept\./);

    await page.unroute(SETTINGS_FILE);
    await page.unroute(WORKER_FILE);
    await dialog.getByRole("button", { name: "Reload" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("status")).toHaveText("1 TextDraw");
    await expect((await openSettings(page)).getByRole("textbox", { name: "Search commands" })).toBeVisible();
  });

  test("are said to be missing where nothing shows in their place, as when the code is copied", async ({ page }) => {
    await page.route("**/assets/live.helper-*.js", async route => route.abort());
    await page.route(WORKER_FILE, async route => route.abort());
    await openEditor(page);
    await addTextDraw(page);
    await page.keyboard.press("ControlOrMeta+Period");
    await expect(page.getByRole("alert")).toHaveText(/^The code could not be loaded\./);
    await page.getByRole("button", { name: "Copy as Pawn" }).click();
    await expect(toast(page, "The Pawn export could not be loaded. Check the connection and try again.")).toBeVisible();
  });

  test("are there with the first picture where the user left them open", async ({ page }) => {
    await openEditor(page);
    await openText(page);
    await waitUntilSaved(page);

    // The field is there by the time the editor shows: it never shows without it.
    await page.addInitScript(`new MutationObserver((_, observer) => {
      if (document.querySelector("header") !== null) {
        observer.disconnect();
        window.first = document.querySelector("[data-slot=dialog-content], .cm-editor") !== null;
      }
    }).observe(document, { childList: true, subtree: true })`);
    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await expect.poll(async () => page.evaluate("window.first")).toBe(true);
  });
});

/**
 * @description
 * Open the editor while the script it starts with is still on its way, and tell what it needed besides before it showed and did not ask for until then.
 * Each such file is waited for after the script, where the page could have asked for both at once.
 *
 * @param page - The page to open it on
 * @param shown - What is there once the editor shows
 * @param part - A file of what shows, without what tells its version
 * @returns A promise that settles with the files
 */
async function listAskedLate(page: Page, shown: string, part: string): Promise<ReadonlyArray<string>> {
  const arrive = await holdFile(page, "editor");
  const listAhead = async (): Promise<ReadonlyArray<string>> => page.evaluate("[...document.querySelectorAll('script[src], link[rel=modulepreload]')].map(asked => asked.src || asked.href)");

  await page.addInitScript(`new MutationObserver((_, observer) => {
    if (document.querySelector("${shown}") !== null) {
      observer.disconnect();
      window.needed = performance.getEntriesByType("resource").map(({ name }) => name).filter(name => name.endsWith(".js"));
    }
  }).observe(document, { childList: true, subtree: true })`);
  await page.goto("/", { waitUntil: "commit" });
  await expect.poll(async () => (await listAhead()).some(name => name.includes(`/${part}-`))).toBe(true);

  const ahead = await listAhead();

  arrive();
  await expect.poll(async () => page.evaluate<number>("window.needed?.length ?? 0")).toBeGreaterThan(0);

  return (await page.evaluate<ReadonlyArray<string>>("window.needed")).filter(name => !ahead.includes(name));
}

test.describe("the page before the editor shows", () => {
  test("asks for what the editor waits for along with the editor, and for none of it only once that runs", async ({ page }) => {
    expect(await listAskedLate(page, "header", "SelectionProperties")).toEqual([]);
  });

  test("shows its mark once that takes a while, and lets the editor take its place", async ({ page }) => {
    const arrive = await holdFile(page, "editor");

    await page.goto("/", { waitUntil: "commit" });

    const mark = page.getByRole("img", { name: "Loading SATD" });

    await expect(mark).toHaveCSS("opacity", "1");
    arrive();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await expect(mark).toHaveCount(0);
  });
});

test.describe("the page before the start page shows", () => {
  test.use({ storageState: NEVER_VISITED });

  test("asks for what that is made of along with the editor, and for none of it only once that runs", async ({ page }) => {
    // The browser was asked how the editor is to start, and has no project yet.
    await page.addInitScript(`localStorage.setItem(${JSON.stringify(VISITED.name)}, ${JSON.stringify(VISITED.value)})`);

    expect(await listAskedLate(page, "header", "StartTemplates")).toEqual([]);
  });
});

test.describe("the page before the editor shows for the very first time", () => {
  test.use({ storageState: NEVER_VISITED });

  test("asks for what the setup is made of along with the editor", async ({ page }) => {
    const late = await listAskedLate(page, "header", "SetupView");

    // The tour comes after the setup, and nothing waits for it.
    expect(late.filter(name => !name.includes("/TourCard-"))).toEqual([]);
  });

  test("does not wait for the picker of a color, which a tile of the setup opens with no empty frame on a slow line, and which takes the keys as it arrives", async ({ page }) => {
    const arrive = await holdFile(page, "ColorPicker");
    const dialog = await visitFirst(page);

    await goToStep(page, "Game");

    const tile = dialog.getByRole("button", { name: "Color", exact: true });
    const picker = page.getByRole("dialog", { name: "Background color" });

    // Each frame is looked at in which there is something to be seen of it and nothing in it, or it was closed.
    await page.evaluate(`(() => {
      const look = () => {
        const popup = document.querySelector("[data-slot=popover-content]");
        const isSeen = popup !== null && popup.offsetWidth > 0 && getComputedStyle(popup).opacity > 0;
        const line = popup?.querySelector("p");

        window.wrong = (window.wrong ?? 0) + Number(isSeen && (popup.hasAttribute("data-closed") || (line && getComputedStyle(line).opacity === "0")));
        requestAnimationFrame(look);
      };

      look();
    })()`);

    await tile.press("Enter");
    await expect(picker.getByText("Loading")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(tile).toBeFocused();
    await expect(picker).toHaveCount(0);

    await tile.click();
    await expect(picker.getByText("Loading")).toHaveCSS("opacity", "1");
    await expect(picker).toHaveCSS("opacity", "1");
    expect(await page.evaluate("window.wrong")).toBe(0);
    arrive();
    await expect(picker.getByRole("slider", { name: "Saturation and brightness" })).toBeFocused();
    await expect(picker.getByText("Loading")).toHaveCount(0);

    await page.keyboard.press("Escape");
    await expect(tile).toBeFocused();
    await expect(dialog).toBeVisible();
  });
});
