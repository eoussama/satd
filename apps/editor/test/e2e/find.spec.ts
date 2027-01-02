import type { Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { canvasText, layer, readSelection, readSteps, readTextDraws, setTextDraws } from "./helpers/document.helper.ts";
import { command } from "./helpers/menu.helper.ts";
import { closeSettings, openSettings, waitUntilSaved } from "./helpers/project.helper.ts";
import { beginProject } from "./helpers/start.helper.ts";
import { clickCanvas } from "./helpers/tool.helper.ts";



/*
 * The search over the list of layers.
 */

const CARD = [
  { name: "panel", text: "_", useBox: true, boxColor: 0x10131CFF, position: { x: 100, y: 100 }, letterSize: { x: 0, y: 20 }, textSize: { x: 500, y: 0 } },
  { name: "card_car", font: 5, position: { x: 120, y: 120 }, textSize: { x: 100, y: 60 }, preview: { model: 560, rotation: { x: 0, y: 0, z: 0 }, zoom: 1, vehicleColors: [1, 1] } },
  { name: "logo", font: 4, text: "LD_SPAC:white", position: { x: 300, y: 120 }, textSize: { x: 40, y: 40 } },
  { name: "card_name", text: "Sultan", position: { x: 120, y: 200 } },
  { name: "card_price", text: "$48,000", position: { x: 120, y: 220 } },
  { name: "card_buy", text: "BUY", position: { x: 120, y: 240 }, textSize: { x: 200, y: 20 }, selectable: true },
  { name: "speed", text: "128", scope: 1, position: { x: 500, y: 400 } },
] as const;

/**
 * @description
 * Read the names of the rows the list shows, from its top
 *
 * @param page - The page the editor is on
 * @returns The names
 */
async function names(page: Page): Promise<Array<string>> {
  return page.getByRole("tree", { name: "Layers" }).getByRole("treeitem").evaluateAll(rows => rows.map(row => row.querySelector("[data-layer-name]")?.textContent ?? ""));
}

test.describe("finding a layer", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("status")).toBeVisible();
    await setTextDraws(page, CARD);
  });

  test("shows what has it in its name, its text or its kind, under the scope it is of", async ({ page }) => {
    const field = page.getByRole("searchbox", { name: "Find a layer" });

    for (const [typed, found] of [
      ["card", ["card_buy", "card_price", "card_name", "card_car"]],
      ["48,000", ["card_price"]],
      ["sultan", ["card_name", "card_car"]],
      ["box", ["panel"]],
      ["picture", ["logo"]],
      ["car sultan 560", ["card_car"]],
      ["click", ["card_buy"]],
      ["128", ["speed"]],
    ] as const) {
      await field.fill(typed);
      await expect(page.locator("[data-slot=layer-found]")).toHaveText(String(found.length));
      expect(await names(page), typed).toEqual(found);
    }

    await expect(page.getByRole("tree", { name: "Layers" }).locator("[data-scope]")).toHaveText(["Per-player1 / 256"]);
    await page.getByRole("button", { name: "Clear the search" }).click();

    expect(await names(page)).toHaveLength(CARD.length);
    await expect(field).toBeFocused();
  });

  test("goes from the shortcut to a selected layer and to its text with the keys alone, and Escape empties the field and then leaves it", async ({ page }) => {
    const field = page.getByRole("searchbox", { name: "Find a layer" });

    await layer(page, "panel").click();
    await page.keyboard.press("ControlOrMeta+f");
    await expect(field).toBeFocused();
    await page.keyboard.type("card");
    await page.keyboard.press("ArrowDown");

    // The first one is gone to, and what was selected still is.
    await expect(page.getByRole("tree", { name: "Layers" })).toBeFocused();
    await expect(page.getByRole("tree", { name: "Layers" })).toHaveAttribute("aria-activedescendant", "layer-card_buy");
    expect(await readSelection(page)).toEqual(["panel"]);

    await page.keyboard.press("Enter");
    expect(await readSelection(page)).toEqual(["card_buy"]);

    await page.keyboard.press("ArrowDown");
    expect(await readSelection(page)).toEqual(["card_price"]);

    await page.keyboard.press("Enter");
    await expect(canvasText(page)).toBeFocused();
    await page.keyboard.type("Sold");
    expect((await readTextDraws(page)).find(textdraw => textdraw.name === "card_price")?.text).toBe("Sold");

    await page.keyboard.press("ControlOrMeta+f");
    await expect(field).toBeFocused();
    await expect(field).toHaveValue("card");
    await page.keyboard.press("Escape");
    await expect(field).toHaveValue("");
    await expect(field).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
  });

  test("selects the first one that is found with Enter in the field", async ({ page }) => {
    await page.getByRole("searchbox", { name: "Find a layer" }).fill("price");
    await page.keyboard.press("Enter");

    expect(await readSelection(page)).toEqual(["card_price"]);
    await expect(page.getByRole("tree", { name: "Layers" })).toBeFocused();
  });

  test("puts the caret where the field is clicked, also once its shortcut had all of it selected", async ({ page }) => {
    const field = page.getByRole("searchbox", { name: "Find a layer" });

    await field.fill("card of the shop");
    await clickCanvas(page, { x: 600, y: 20 });
    await page.keyboard.press("ControlOrMeta+f");
    await expect(field).toBeFocused();
    await clickCanvas(page, { x: 600, y: 20 });
    await field.click({ position: { x: 50, y: 12 } });
    await page.keyboard.type("|");

    await expect(field).toHaveValue(/^c[^|]*\|[^|]*p$/);
  });

  test("keeps what is typed and what is selected while the canvas and the list are worked on", async ({ page }) => {
    const field = page.getByRole("searchbox", { name: "Find a layer" });

    await field.fill("card");
    await clickCanvas(page, { x: 320, y: 140 });

    expect(await readSelection(page)).toEqual(["logo"]);
    await expect(field).toHaveValue("card");

    await layer(page, "card_buy").click({ modifiers: ["ControlOrMeta"] });
    await layer(page, "card_name").click({ modifiers: ["ControlOrMeta"] });
    expect(await readSelection(page)).toEqual(["logo", "card_buy", "card_name"]);

    await field.fill("");
    expect(await readSelection(page)).toEqual(["logo", "card_buy", "card_name"]);

    // All that is found is selected from the list, and not what does not show there.
    await field.fill("card");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ControlOrMeta+a");
    expect((await readSelection(page)).toSorted()).toEqual(["card_buy", "card_car", "card_name", "card_price"]);
  });

  test("says that nothing is found, and shows all from there", async ({ page }) => {
    const field = page.getByRole("searchbox", { name: "Find a layer" });

    await field.fill("speedometer");
    await expect(page.getByText("No layer has that in its name, its text or its kind.")).toBeVisible();
    await page.getByRole("button", { name: "Show all", exact: true }).click();

    expect(await names(page)).toHaveLength(CARD.length);
    await expect(field).toBeFocused();
  });

  test("drops a row that is dragged between the two it is dropped between, whatever is not found there, as one step", async ({ page }) => {
    await page.getByRole("searchbox", { name: "Find a layer" }).fill("card");

    const [buy, name] = [(await layer(page, "card_buy").boundingBox())!, (await layer(page, "card_name").boundingBox())!];
    const steps = await readSteps(page);

    await page.mouse.move(buy.x + 60, buy.y + buy.height / 2);
    await page.mouse.down();
    await page.mouse.move(buy.x + 60, name.y + name.height, { steps: 8 });
    await expect(page.locator("[data-drop-line]")).toBeVisible();
    await page.mouse.up();

    // The logo lies between the name and the car, and is still over the car.
    expect((await readTextDraws(page)).map(textdraw => textdraw.name)).toEqual(["panel", "card_car", "card_buy", "logo", "card_name", "card_price", "speed"]);
    expect(await names(page)).toEqual(["card_price", "card_name", "card_buy", "card_car"]);
    expect(await readSteps(page)).toBe(steps + 1);
  });

  test("renames a TextDraw that is selected and not found where its row would be", async ({ page }) => {
    await layer(page, "panel").click();
    await page.getByRole("searchbox", { name: "Find a layer" }).fill("card");
    await clickCanvas(page, { x: 480, y: 280 });
    expect(await readSelection(page)).toEqual(["panel"]);

    await page.keyboard.press("F2");
    await expect(page.getByRole("textbox", { name: "TextDraw name" })).toBeFocused();
    await page.keyboard.type("card_back");
    await page.keyboard.press("Enter");

    expect(await names(page)).toContain("card_back");
  });

  test("is reached from the edit menu and from the command menu, which open the panel for it", async ({ page }) => {
    const field = page.getByRole("searchbox", { name: "Find a layer" });

    await page.keyboard.press("ControlOrMeta+Shift+1");
    await expect(field).toBeHidden();
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await page.getByRole("menuitem", { name: /^Find a layer/ }).click();
    await expect(field).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    await command(page, "find a layer", /^Find a layer/);
    await expect(field).toBeFocused();
  });

  test("leaves its shortcut to a field of code, which has a search of its own, and rests under a dialog", async ({ page }) => {
    const field = page.getByRole("searchbox", { name: "Find a layer" });

    await page.keyboard.press("ControlOrMeta+j");
    await expect(page.locator("[data-slot=sheet-field] .cm-content")).toBeFocused();
    await page.keyboard.press("ControlOrMeta+f");
    await expect(page.locator("[data-slot=sheet-field] .cm-search")).toBeVisible();
    await expect(field).not.toBeFocused();
    await page.keyboard.press("Escape");

    // The page behind a dialog is hidden from whoever goes by names.
    await openSettings(page, "Editor");
    await page.keyboard.press("ControlOrMeta+f");
    await expect(page.locator("[data-slot=layer-search] input")).not.toBeFocused();
    await closeSettings(page);
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("ControlOrMeta+f");
    await expect(field).toBeFocused();
  });

  test("goes with the project it was typed in", async ({ page }) => {
    const field = page.getByRole("searchbox", { name: "Find a layer" });

    await field.fill("card");
    await waitUntilSaved(page);
    await beginProject(page);
    await setTextDraws(page, [{ name: "Fuel", text: "Fuel" }]);

    await expect(field).toHaveValue("");
    expect(await names(page)).toEqual(["Fuel"]);
  });

  test("stays quick with as many layers as a server holds", async ({ page }) => {
    await setTextDraws(page, Array.from({ length: 2304 }, (_, index) => ({ name: `T${index}`, text: index % 9 === 0 ? "BUY" : `Row ${index}`, scope: index < 2048 ? 0 : 1 } as const)));

    const field = page.getByRole("searchbox", { name: "Find a layer" });
    const started = Date.now();

    await field.pressSequentially("buy");
    await expect(page.locator("[data-slot=layer-found]")).toHaveText("256");
    await expect(layer(page, "T2295")).toBeVisible();
    await field.fill("T17");
    await expect(page.locator("[data-slot=layer-found]")).toHaveText("111");
    expect(await page.getByRole("treeitem").count()).toBeLessThan(60);
    await field.fill("");
    await expect(layer(page, "T2303")).toBeVisible();
    expect(Date.now() - started).toBeLessThan(3000);

    // What is selected is in view again once all of the list is.
    await page.evaluate("window.__SATD__.document.getState().select(['T100'])");
    await expect(layer(page, "T100")).toBeInViewport();
    await field.fill("buy");
    await expect(layer(page, "T2295")).toBeInViewport();
    await field.fill("");
    await expect(layer(page, "T100")).toBeInViewport();
  });
});
