import type { Locator, Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { codeField, openText } from "./helpers/code.helper.ts";
import { addTextDraw, layer, setTextDraws } from "./helpers/document.helper.ts";
import { command } from "./helpers/menu.helper.ts";
import { openEditor } from "./helpers/project.helper.ts";



/**
 * @description
 * Find the side panel, which holds the properties and the layers
 *
 * @param page - The page the editor is on
 * @returns The panel
 */
function side(page: Page): Locator {
  return page.locator("[data-panel=side]");
}

/**
 * @description
 * Find a half of the side panel
 *
 * @param page - The page the editor is on
 * @param name - What it is called
 * @returns The half, with its header
 */
function half(page: Page, name: "Layers" | "Properties"): Locator {
  return page.getByRole("complementary", { name });
}

/**
 * @description
 * Find the button that collapses a half of the side panel and opens it again
 *
 * @param page - The page the editor is on
 * @param name - What the half is called
 * @returns The button
 */
function toggle(page: Page, name: "layers" | "properties"): Locator {
  return page.getByRole("button", { name: `Toggle ${name} panel` });
}

/**
 * @description
 * Find the line between the halves
 *
 * @param page - The page the editor is on
 * @returns The line
 */
function line(page: Page): Locator {
  return page.getByRole("separator", { name: "Resize properties and layers" });
}

/**
 * @description
 * Read how wide something is on the page
 *
 * @param locator - What to measure
 * @returns Its width, in CSS pixels
 */
async function widthOf(locator: Locator): Promise<number> {
  return (await locator.boundingBox())!.width;
}

/**
 * @description
 * Read how tall both halves are
 *
 * @param page - The page the editor is on
 * @returns The height of the properties and that of the layers, in CSS pixels
 */
async function heights(page: Page): Promise<Array<number>> {
  return Promise.all((["Properties", "Layers"] as const).map(async name => (await half(page, name).boundingBox())!.height));
}

/**
 * @description
 * Drag the edge of a panel, or the line between the halves, with the mouse
 *
 * @param page - The page it is on
 * @param edge - The edge
 * @param by - How far to drag it to the right and down, in CSS pixels
 * @param by.x - To the right, which is below zero to the left
 * @param by.y - Down, which is below zero up
 * @returns A promise that settles once the mouse is released
 */
async function drag(page: Page, edge: Locator, by: { readonly x?: number; readonly y?: number }): Promise<void> {
  const box = (await edge.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + (by.x ?? 0), y + (by.y ?? 0), { steps: 8 });
  await page.mouse.up();
}

/**
 * @description
 * What a panel holds under its header while nothing is selected and there is no TextDraw
 */
const CONTENT = { Properties: "Nothing selected", Layers: "No TextDraws yet" } as const;

test.describe("the side panel", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("status")).toBeVisible();
  });

  test("closes from the button beside the preview, which shows whether it is open, and leaves its room to the stage", async ({ page }) => {
    const button = page.getByRole("button", { name: "Toggle side panel" });
    const stage = page.getByRole("main");
    const before = await widthOf(stage);

    await expect(button).toHaveAttribute("aria-pressed", "true");
    await button.click();

    await expect(side(page)).toHaveCount(0);
    await expect(button).toHaveAttribute("aria-pressed", "false");
    expect(await widthOf(stage)).toBe(before + 264);

    await button.click();

    await expect(half(page, "Properties")).toBeVisible();
    await expect(half(page, "Layers")).toBeVisible();
    expect(await widthOf(stage)).toBe(before);
  });

  test("closes and opens with its shortcut, from a field as well, and hands the focus to its button", async ({ page }) => {
    const button = page.getByRole("button", { name: "Toggle side panel" });

    await page.keyboard.press("ControlOrMeta+b");
    await expect(side(page)).toHaveCount(0);

    await page.keyboard.press("ControlOrMeta+b");
    await expect(side(page)).toBeVisible();

    await page.getByRole("spinbutton", { name: "Width" }).focus();
    await page.keyboard.press("ControlOrMeta+b");

    await expect(side(page)).toHaveCount(0);
    await expect(button).toBeFocused();

    await page.keyboard.press("Enter");

    await expect(side(page)).toBeVisible();
    await expect(button).toBeFocused();

    // In the text, where a browser would have the letters bold, it leaves the caret and the text as they are.
    await openText(page);
    await codeField(page, "Text of the document").click();
    await page.keyboard.press("ControlOrMeta+b");

    await expect(side(page)).toHaveCount(0);
    await expect(codeField(page, "Text of the document")).toBeFocused();
    await expect(codeField(page, "Text of the document").locator("b, strong")).toHaveCount(0);
  });

  test("resizes by dragging its edge, the stage taking what is left, and stops at the narrowest and the widest it can be", async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 800 });

    const edge = page.getByRole("separator", { name: "Resize side panel" });
    const stage = page.getByRole("main");
    const before = await widthOf(stage);

    // It is as tall as both halves.
    expect((await edge.boundingBox())!.height).toBe((await side(page).boundingBox())!.height);

    await drag(page, edge, { x: -60 });

    expect(await widthOf(side(page))).toBe(324);
    expect(await widthOf(stage)).toBe(before - 60);

    await drag(page, edge, { x: 300 });

    expect(await widthOf(side(page))).toBe(200);

    await drag(page, edge, { x: -900 });

    expect(await widthOf(side(page))).toBe(480);
  });

  test("leaves the stage room when it is resized in a narrow window", async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 700 });
    await drag(page, page.getByRole("separator", { name: "Resize side panel" }), { x: -400 });

    expect(await widthOf(page.getByRole("main"))).toBe(320);
  });

  test("resizes from the keyboard, goes back to its width on a double click, and has it back with Escape in the middle of a drag", async ({ page }) => {
    const edge = page.getByRole("separator", { name: "Resize side panel" });

    await edge.focus();
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");

    expect(await widthOf(side(page))).toBe(296);

    await page.keyboard.press("Home");

    expect(await widthOf(side(page))).toBe(200);

    await edge.dblclick();

    expect(await widthOf(side(page))).toBe(264);

    const { x } = (await edge.boundingBox())!;

    await page.mouse.move(x + 4, 200);
    await page.mouse.down();
    await page.mouse.move(x - 96, 200, { steps: 4 });

    expect(await widthOf(side(page))).toBe(364);

    await page.keyboard.press("Escape");
    await page.mouse.move(x - 196, 200, { steps: 4 });
    await page.mouse.up();

    expect(await widthOf(side(page))).toBe(264);
  });

  test("keeps all that is in the properties within reach at its narrowest", async ({ page }) => {
    await setTextDraws(page, [
      { name: "Title", text: "Score" },
      { name: "Logo", font: 4, text: "LD_SPAC:white", textSize: { x: 40, y: 40 } },
      { name: "Car", font: 5, textSize: { x: 100, y: 60 }, preview: { model: 411, rotation: { x: -15, y: 0, z: -35 }, zoom: 1, vehicleColors: [79, 1] } },
    ]);

    const panel = half(page, "Properties");

    await page.getByRole("separator", { name: "Resize side panel" }).focus();
    await page.keyboard.press("Home");
    expect(await widthOf(side(page))).toBe(200);

    for (const [name, modifiers] of [["Title", []], ["Logo", ["ControlOrMeta"]], ["Car", ["ControlOrMeta"]], ["Car", []]] as const) {
      await layer(page, name).click({ modifiers: [...modifiers] });

      const beyond = await panel.evaluate((element) => {
        const { right } = element.getBoundingClientRect();

        return [...element.querySelectorAll("button, input, textarea, [data-slot=text-length]")]
          .filter(control => control.getBoundingClientRect().width > 1 && control.getBoundingClientRect().right > right)
          .map(control => control.getAttribute("aria-label") ?? control.textContent);
      });

      expect(beyond, name).toEqual([]);
    }

    // The two scopes stand apart, one under the other.
    const [global, own] = await Promise.all(["Global", "Per-player"].map(async scope => (await panel.getByRole("button", { name: scope, exact: true }).boundingBox())!));

    expect(own!.y).toBeGreaterThanOrEqual(global!.y + global!.height);
  });

  test("lies over the stage in a narrow window, at the right under the bar with the tabs, with nothing but the toolbox at the left", async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 700 });

    const panel = (await side(page).boundingBox())!;
    const stage = (await page.getByRole("main").boundingBox())!;

    expect([stage.x, stage.width]).toEqual([44, 600 - 44]);
    expect([panel.x + panel.width, panel.y, panel.y + panel.height]).toEqual([600, stage.y, stage.y + stage.height]);

    await page.getByRole("button", { name: "Toggle side panel" }).click();
    await expect(side(page)).toHaveCount(0);
  });

  test("is as it was left after the page is loaded again: its width, how it is shared, what is collapsed, and whether it is open", async ({ page }) => {
    await drag(page, page.getByRole("separator", { name: "Resize side panel" }), { x: -72 });
    await drag(page, line(page), { y: 80 });

    const before = await heights(page);

    await page.reload();

    await expect(half(page, "Layers")).toBeVisible();
    expect(await widthOf(side(page))).toBe(336);
    expect(await heights(page)).toEqual(before);

    await toggle(page, "layers").click();
    await page.reload();

    await expect(toggle(page, "layers")).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByText(CONTENT.Layers)).toBeHidden();

    await toggle(page, "layers").click();
    expect(await heights(page)).toEqual(before);

    await page.getByRole("button", { name: "Toggle side panel" }).click();
    await page.reload();

    await expect(page.getByRole("button", { name: "Toggle side panel" })).toHaveAttribute("aria-pressed", "false");
    await expect(side(page)).toHaveCount(0);
  });

  test("comes back as the code is closed in a window with no room for both, also once the page was loaded again meanwhile", async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 700 });
    await expect(side(page)).toBeVisible();
    await page.keyboard.press("ControlOrMeta+j");
    await expect(page.locator("[data-panel=sheet]")).toBeVisible();
    await expect(side(page)).toHaveCount(0);

    await page.reload();
    await expect(page.locator("[data-panel=sheet]")).toBeVisible();
    await expect(side(page)).toHaveCount(0);
    await page.getByRole("button", { name: "Code", exact: true }).click();
    await expect(page.locator("[data-panel=sheet]")).toHaveCount(0);
    await expect(side(page)).toBeVisible();
  });

  test("opens in the window it is opened in, and leaves the code open in one with no room for both", async ({ context, page }) => {
    const narrow = await context.newPage();

    await narrow.setViewportSize({ width: 900, height: 700 });
    await openEditor(narrow);
    await page.bringToFront();
    await page.getByRole("button", { name: "Toggle side panel" }).click();
    await page.getByRole("button", { name: "Code", exact: true }).click();
    await expect(narrow.locator("[data-panel=sheet]")).toBeVisible();
    await page.getByRole("button", { name: "Toggle side panel" }).click();
    await expect(side(page)).toBeVisible();
    // The settings are read by the other window a moment later.
    await narrow.bringToFront();
    await expect(narrow.getByRole("button", { name: "Code", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(side(narrow)).toHaveCount(0);
    await expect(page.locator("[data-panel=sheet]")).toBeVisible();
    await expect(side(page)).toBeVisible();

    await narrow.getByRole("button", { name: "Code", exact: true }).click();
    await expect(side(narrow)).toBeVisible();
  });

  test("opens as somebody left the layers and the properties while each was a panel of its own", async ({ page }) => {
    const open = async (layers: boolean, properties: boolean): Promise<void> => {
      await page.evaluate(settings => localStorage.setItem("satd.settings", settings), JSON.stringify({
        version: 1,
        panels: { layers: { width: 300, collapsed: !layers }, sheet: { width: 380, collapsed: true }, properties: { width: 320, collapsed: !properties } },
        view: { grid: true },
        canvas: {},
        editor: {},
        shortcuts: { version: 1, overrides: {} },
      }));
      await page.reload();
      await expect(page.getByRole("status")).toBeVisible();
    };

    await open(true, true);
    expect(await widthOf(side(page))).toBe(320);
    await expect(toggle(page, "properties")).toHaveAttribute("aria-expanded", "true");
    await expect(toggle(page, "layers")).toHaveAttribute("aria-expanded", "true");

    await open(false, true);
    await expect(toggle(page, "properties")).toHaveAttribute("aria-expanded", "true");
    await expect(toggle(page, "layers")).toHaveAttribute("aria-expanded", "false");

    await open(true, false);
    await expect(toggle(page, "properties")).toHaveAttribute("aria-expanded", "false");
    await expect(toggle(page, "layers")).toHaveAttribute("aria-expanded", "true");

    await open(false, false);
    await expect(side(page)).toHaveCount(0);
    await page.keyboard.press("ControlOrMeta+b");
    await expect(toggle(page, "properties")).toHaveAttribute("aria-expanded", "true");
    await expect(toggle(page, "layers")).toHaveAttribute("aria-expanded", "true");
  });

  test("opens at its defaults when what the browser kept cannot be read", async ({ page }) => {
    for (const kept of ["{\"version\":1,\"panels\":{\"side\":{\"wid", JSON.stringify({ version: 0, layers: 999 })]) {
      await page.evaluate(settings => localStorage.setItem("satd.settings", settings), kept);
      await page.reload();

      await expect(half(page, "Layers")).toBeVisible();
      expect(await widthOf(side(page))).toBe(264);
    }
  });
});

test.describe("the halves of the side panel", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("status")).toBeVisible();
  });

  test("share its height by the line between them, which is dragged, and evenly after a double click", async ({ page }) => {
    const [properties, layers] = await heights(page);

    await drag(page, line(page), { y: 100 });

    expect(await heights(page)).toEqual([properties! + 100, layers! - 100]);
    await expect(line(page)).toHaveAttribute("aria-valuetext", /^Properties 6\d%, layers 3\d%$/);

    await line(page).dblclick();

    expect(await heights(page)).toEqual([properties, layers]);
    await expect(line(page)).toHaveAttribute("aria-valuetext", "Properties 50%, layers 50%");
  });

  test("leave the focus on the line as it is dragged over the search, and on the edge over the code, and select no text, as Safari would", async ({ page }) => {
    await setTextDraws(page, [{ name: "Title", text: "Score" }]);
    await toggle(page, "properties").click();
    await drag(page, line(page), { y: 360 });

    await expect(toggle(page, "properties")).toHaveAttribute("aria-expanded", "true");
    await expect(line(page)).toBeFocused();

    await openText(page);
    await drag(page, page.getByRole("separator", { name: "Resize side panel" }), { x: -120, y: 60 });

    await expect(page.getByRole("separator", { name: "Resize side panel" })).toBeFocused();
    expect(await page.evaluate("getSelection().toString()")).toBe("");
  });

  test("keep their least height, collapse to their header further on, and open again on the way back", async ({ page }) => {
    const { x, y, width, height } = (await line(page).boundingBox())!;
    const top = (await side(page).boundingBox())!.y;
    const [first, whole] = [y + height / 2, (await side(page).boundingBox())!.height];

    await page.mouse.move(x + width / 2, first);
    await page.mouse.down();
    await page.mouse.move(x + width / 2, top + 130, { steps: 6 });

    expect(await heights(page)).toEqual([160, whole - 160]);

    await page.mouse.move(x + width / 2, top + 60, { steps: 3 });

    const [collapsed, rest] = await heights(page);

    expect(collapsed).toBeLessThanOrEqual(36);
    expect(rest).toBe(whole - collapsed!);
    await expect(half(page, "Properties").getByText("Nothing selected")).toBeVisible();
    await expect(page.getByRole("region", { name: "Screen" })).toBeHidden();

    await page.mouse.move(x + width / 2, top + 240, { steps: 3 });

    expect(await heights(page)).toEqual([240, whole - 240]);

    await page.mouse.move(x + width / 2, top + whole - 20, { steps: 6 });
    await page.mouse.up();

    await expect(page.getByText(CONTENT.Layers)).toBeHidden();
    await expect(toggle(page, "layers")).toHaveAttribute("aria-expanded", "false");

    // It opens as it was before that drag.
    await toggle(page, "layers").click();
    expect((await heights(page))[1]).toBe(Math.floor(whole / 2));
  });

  test("are shared from the keyboard, and put back as they were with Escape in the middle of a drag", async ({ page }) => {
    const before = await heights(page);

    await line(page).focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");

    expect((await heights(page))[0]).toBe(before[0]! + 32);

    await page.keyboard.press("End");
    await expect(line(page)).toHaveAttribute("aria-valuetext", "Layers collapsed");
    await page.keyboard.press("ArrowUp");
    expect((await heights(page))[1]).toBe(160);
    await expect(line(page)).toBeFocused();

    await page.keyboard.press("Enter");
    expect(await heights(page)).toEqual(before);

    const { x, y, width, height } = (await line(page).boundingBox())!;

    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.down();
    await page.mouse.move(x + width / 2, y + 330, { steps: 4 });
    await expect(line(page)).toHaveAttribute("aria-valuetext", "Layers collapsed");
    await page.keyboard.press("Escape");
    await page.mouse.up();

    expect(await heights(page)).toEqual(before);
  });

  test("collapse and open from the button at the end of their header, one of them always open", async ({ page }) => {
    await toggle(page, "layers").click();

    await expect(page.getByText(CONTENT.Layers)).toBeHidden();
    await expect(half(page, "Layers").getByRole("tab", { name: "Layers" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Screen" })).toBeVisible();

    await toggle(page, "properties").click();

    await expect(page.getByRole("region", { name: "Screen" })).toBeHidden();
    await expect(page.getByText(CONTENT.Layers)).toBeVisible();
    await expect(toggle(page, "layers")).toHaveAttribute("aria-expanded", "true");

    await toggle(page, "properties").click();

    await expect(page.getByRole("region", { name: "Screen" })).toBeVisible();
    await expect(page.getByText(CONTENT.Layers)).toBeVisible();
  });

  test("collapse and open with their shortcuts, with the side panel when that is closed, and hand the focus to their button", async ({ page }) => {
    await page.getByRole("spinbutton", { name: "Width" }).focus();
    await page.keyboard.press("ControlOrMeta+Shift+2");

    await expect(page.getByRole("region", { name: "Screen" })).toBeHidden();
    await expect(toggle(page, "properties")).toBeFocused();

    await page.keyboard.press("Enter");

    await expect(page.getByRole("region", { name: "Screen" })).toBeVisible();
    await expect(toggle(page, "properties")).toBeFocused();

    await page.keyboard.press("ControlOrMeta+Shift+1");
    await expect(page.getByText(CONTENT.Layers)).toBeHidden();

    await page.keyboard.press("ControlOrMeta+b");
    await expect(side(page)).toHaveCount(0);
    await page.keyboard.press("ControlOrMeta+Shift+1");

    await expect(page.getByText(CONTENT.Layers)).toBeVisible();
    await expect(page.getByRole("region", { name: "Screen" })).toBeVisible();
  });

  test("hand on the focus from the color picker and the list of choices of a field as well, which stand outside of the panel", async ({ page }) => {
    await setTextDraws(page, [{ name: "Title", text: "Score" }]);
    await layer(page, "Title").click();

    for (const opener of [page.getByRole("button", { name: "Pick the color", exact: true }), page.getByRole("combobox", { name: "Font" })]) {
      await opener.click();
      await expect(page.getByRole("dialog", { name: "Color" }).or(page.getByRole("listbox")).locator(":focus")).toHaveCount(1);
      await page.keyboard.press("ControlOrMeta+Shift+2");

      await expect(toggle(page, "properties")).toBeFocused();

      await page.keyboard.press("ControlOrMeta+Shift+2");
      await opener.click();
      await expect(page.getByRole("dialog", { name: "Color" }).or(page.getByRole("listbox")).locator(":focus")).toHaveCount(1);
      await page.keyboard.press("ControlOrMeta+b");

      await expect(page.getByRole("button", { name: "Toggle side panel" })).toBeFocused();

      await page.keyboard.press("ControlOrMeta+b");
    }
  });

  test("are opened where they were scrolled to, whatever closed them", async ({ page }) => {
    await setTextDraws(page, Array.from({ length: 60 }, (_, index) => ({ id: `t${index}`, name: `t${index}` })));
    await layer(page, "t55").click();

    const tops = async (): Promise<Array<number>> => Promise.all([
      half(page, "Properties").locator("[data-area-start]").evaluate(({ scrollTop }) => scrollTop),
      page.getByRole("tree", { name: "Layers" }).evaluate(({ parentElement }) => parentElement!.scrollTop),
    ]);

    await half(page, "Properties").getByText("In the game").hover();
    await page.mouse.wheel(0, 90);
    await layer(page, "t55").hover();
    await page.mouse.wheel(0, 200);

    // Some browsers go on scrolling for a moment after the wheel is still.
    let before = await tops();

    await expect.poll(async () => {
      const last = before;

      before = await tops();

      return Math.min(...before) > 50 && before.every((top, index) => top === last[index]);
    }).toBe(true);

    const button = page.getByRole("button", { name: "Toggle side panel" });

    await button.click();
    await button.click();
    expect(await tops()).toEqual(before);

    // With the layers collapsed there is room for more of the properties, or for all of them, and less of them to scroll.
    for (const [index, name] of (["properties", "layers"] as const).entries()) {
      await toggle(page, name).click();
      await toggle(page, name).click();
      expect((await tops())[index]).toBe(before[index]);
    }
  });

  test("still say what is selected and how many layers and issues there are, collapsed", async ({ page }) => {
    await setTextDraws(page, [{ name: "Title", text: "Score" }, { name: "Long", text: "a".repeat(1100) }]);
    await layer(page, "Title").click();
    await toggle(page, "properties").click();

    await expect(half(page, "Properties").getByRole("textbox", { name: "Name" })).toHaveValue("Title");

    await layer(page, "Long").click();
    await expect(half(page, "Properties").getByRole("textbox", { name: "Name" })).toHaveValue("Long");

    await toggle(page, "layers").click();
    await expect(half(page, "Layers").locator("[data-slot=layer-count]")).toHaveText("TextDraws: 2");
    await expect(half(page, "Layers").getByRole("tab", { name: /^Issues\s*1$/ })).toBeVisible();

    // A tab opens the list it is of.
    await half(page, "Layers").getByRole("tab", { name: /^Issues/ }).click();
    await expect(half(page, "Layers").getByRole("listitem").first()).toBeVisible();
  });

  test("open for whatever goes to something in them, and stay open", async ({ page }) => {
    await setTextDraws(page, [{ name: "Title", text: "Score", letterSize: { x: 0, y: 1 } }]);
    await layer(page, "Title").click();
    await page.getByRole("application", { name: "Canvas" }).focus();

    // A layer is looked for and renamed in the list.
    await toggle(page, "layers").click();
    await page.keyboard.press("ControlOrMeta+f");
    await expect(page.getByRole("searchbox", { name: "Find a layer" })).toBeFocused();

    await toggle(page, "layers").click();
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("F2");
    await expect(half(page, "Layers").getByRole("textbox", { name: "Name" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(layer(page, "Title")).toBeVisible();

    // Its text is typed in the properties, where none of it shows on the canvas.
    await toggle(page, "properties").click();
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("Enter");
    await expect(half(page, "Properties").getByRole("textbox", { name: "Text", exact: true })).toBeFocused();
    await expect(layer(page, "Title")).toBeVisible();

    // The command menu goes to the lists.
    await page.keyboard.press("ControlOrMeta+b");
    await command(page, "show the layers", /^Show the layers/);
    await expect(layer(page, "Title")).toBeVisible();
  });

  test("have the list of layers go along with what is selected, also as it opens", async ({ page }) => {
    await setTextDraws(page, Array.from({ length: 60 }, (_, index) => ({ name: `T${index}`, text: "Row" })));
    await page.evaluate("window.__SATD__.document.getState().select(['T2'])");
    await expect(layer(page, "T2")).toBeInViewport();

    await toggle(page, "layers").click();
    await page.evaluate("window.__SATD__.document.getState().select(['T50'])");
    await toggle(page, "layers").click();

    await expect(layer(page, "T50")).toBeInViewport();
  });

  test("open their menus and what picks a color toward the canvas, inside the window", async ({ page }) => {
    await addTextDraw(page, "Text");

    const swatch = page.getByRole("button", { name: "Pick the color", exact: true });
    const { y: top } = (await swatch.boundingBox())!;
    const { x: edge } = (await page.locator("[data-panel=side]").boundingBox())!;

    await swatch.click();

    // Beside the panel, of which it covers nothing, and level with the row it is of.
    await expect.poll(async () => {
      const { width, x, y } = (await page.getByRole("dialog", { name: "Color" }).boundingBox())!;

      return [edge - x - width, y - top].map(Math.round);
    }).toEqual([8, 0]);
    await page.keyboard.press("Escape");

    await page.getByRole("tree", { name: "Layers" }).getByRole("treeitem").click({ button: "right", position: { x: 220, y: 14 } });

    const menu = (await page.getByRole("menu").boundingBox())!;

    expect(menu.x + menu.width).toBeLessThanOrEqual(1280);
    expect(menu.y + menu.height).toBeLessThanOrEqual(720);

    await page.getByRole("menuitem", { name: /^Order/ }).hover();

    const inner = (await page.getByRole("menu").last().boundingBox())!;

    expect(inner.x + inner.width).toBeLessThanOrEqual(1280);
  });

  test("are both of use in a window 560 pixels high, and one gives way in a lower one and says so", async ({ page }) => {
    await setTextDraws(page, [{ name: "Title", text: "Score" }]);
    await layer(page, "Title").click();
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.setViewportSize({ width: 1280, height: 560 });

    await expect(layer(page, "Title")).toBeInViewport({ ratio: 1 });
    await expect(half(page, "Properties").getByRole("textbox", { name: "Text", exact: true })).toBeInViewport({ ratio: 1 });

    await page.setViewportSize({ width: 1280, height: 360 });

    await expect(layer(page, "Title")).toBeHidden();
    await expect(half(page, "Properties").getByRole("textbox", { name: "Text", exact: true })).toBeVisible();
    await toggle(page, "layers").hover();
    await expect(page.getByText("This window has room for one of the two")).toBeVisible();

    // The other one takes its place.
    await toggle(page, "layers").click();
    await expect(layer(page, "Title")).toBeInViewport({ ratio: 1 });
    await expect(half(page, "Properties").getByRole("textbox", { name: "Text", exact: true })).toBeHidden();

    // Both are there again in a window with the room.
    await page.setViewportSize({ width: 1280, height: 720 });
    await expect(layer(page, "Title")).toBeVisible();
    await expect(half(page, "Properties").getByRole("textbox", { name: "Text", exact: true })).toBeVisible();
  });

  test("leave the one with the focus open as the window gets too low for both", async ({ page }) => {
    await setTextDraws(page, [{ name: "Title", text: "Score" }]);
    await page.getByRole("searchbox", { name: "Find a layer" }).focus();
    await page.setViewportSize({ width: 1280, height: 360 });

    await expect(toggle(page, "properties")).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("searchbox", { name: "Find a layer" })).toBeFocused();

    // A field of the properties keeps its place as well, though the layers were asked for before.
    const field = half(page, "Properties").getByRole("spinbutton", { name: "Position X" });

    await page.setViewportSize({ width: 1280, height: 720 });
    await layer(page, "Title").click();
    await page.keyboard.press("ControlOrMeta+f");
    await field.click();
    await page.setViewportSize({ width: 1280, height: 360 });

    await expect(toggle(page, "layers")).toHaveAttribute("aria-expanded", "false");
    await expect(field).toBeFocused();
  });

  test("leave the properties open in a window that gets too low for both right after the line between them was dragged", async ({ page }) => {
    await drag(page, line(page), { y: 40 });
    await page.setViewportSize({ width: 1280, height: 360 });

    await expect(toggle(page, "properties")).toHaveAttribute("aria-expanded", "true");
    await expect(toggle(page, "layers")).toHaveAttribute("aria-expanded", "false");
    await expect(line(page)).toBeFocused();
  });
});
