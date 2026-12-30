import type { Locator, Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { layer, setTextDraws } from "./helpers/document.helper.ts";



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
 * Drag the edge of a panel sideways with the mouse
 *
 * @param page - The page the panel is on
 * @param edge - The edge of the panel
 * @param distance - How far to drag it to the right, in CSS pixels, which is below zero to the left
 * @returns A promise that settles once the mouse is released
 */
async function drag(page: Page, edge: Locator, distance: number): Promise<void> {
  const box = (await edge.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + distance, y, { steps: 8 });
  await page.mouse.up();
}

test.describe("the panels", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("status")).toBeVisible();
  });

  test("collapse from the bar over the stage, and leave their room to it", async ({ page }) => {
    const layers = page.getByRole("complementary", { name: "Layers" });
    const stage = page.getByRole("main");
    const before = await widthOf(stage);

    await page.getByRole("button", { name: "Toggle layers panel" }).click();

    await expect(layers).toBeHidden();
    expect(await widthOf(stage)).toBe(before + 264);
    // The toolbox stands before it.
    expect((await stage.boundingBox())!.x).toBe(44);
  });

  test("lie over the stage in a narrow window, under the bar with their buttons and beside the toolbox", async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 700 });

    const properties = page.getByRole("complementary", { name: "Properties" });
    const layers = page.getByRole("complementary", { name: "Layers" });

    expect(await widthOf(page.getByRole("main"))).toBe(600 - 44);
    expect((await layers.boundingBox())!.x).toBe(44);

    await page.getByRole("button", { name: "Toggle properties panel" }).click();
    await expect(properties).toBeHidden();
    await page.getByRole("button", { name: "Toggle layers panel" }).click();
    await expect(layers).toBeHidden();
  });

  test("collapse and open again from the bar over the stage, where the button shows whether the panel is open", async ({ page }) => {
    const properties = page.getByRole("complementary", { name: "Properties" });
    const toggle = page.getByRole("button", { name: "Toggle properties panel" });

    await expect(toggle).toHaveAttribute("aria-pressed", "true");

    await toggle.click();

    await expect(properties).toBeHidden();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");

    await toggle.click();

    await expect(properties).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
  });

  test("hand the focus to the button over the stage when they collapse with it, so the keyboard keeps its place", async ({ page }) => {
    const layers = page.getByRole("complementary", { name: "Layers" });
    const toggle = page.getByRole("button", { name: "Toggle layers panel" });

    await layers.getByRole("tab", { name: "Layers" }).focus();
    await page.keyboard.press("ControlOrMeta+Shift+1");

    await expect(layers).toBeHidden();
    await expect(toggle).toBeFocused();

    await page.keyboard.press("Enter");

    await expect(layers).toBeVisible();
    await expect(toggle).toBeFocused();

    await layers.getByRole("separator").focus();
    await page.keyboard.press("ControlOrMeta+Shift+1");

    await expect(layers).toBeHidden();
    await expect(toggle).toBeFocused();
  });

  test("collapse and open again with their shortcuts", async ({ page }) => {
    await page.keyboard.press("ControlOrMeta+Shift+1");

    await expect(page.getByRole("complementary", { name: "Layers" })).toBeHidden();
    await expect(page.getByRole("complementary", { name: "Properties" })).toBeVisible();

    await page.keyboard.press("ControlOrMeta+Shift+2");

    await expect(page.getByRole("complementary", { name: "Properties" })).toBeHidden();

    await page.keyboard.press("ControlOrMeta+Shift+1");
    await page.keyboard.press("ControlOrMeta+Shift+2");

    await expect(page.getByRole("complementary", { name: "Layers" })).toBeVisible();
    await expect(page.getByRole("complementary", { name: "Properties" })).toBeVisible();
  });

  test("resize by dragging their edge, the stage taking what is left", async ({ page }) => {
    const layers = page.getByRole("complementary", { name: "Layers" });
    const properties = page.getByRole("complementary", { name: "Properties" });
    const stage = page.getByRole("main");
    const before = await widthOf(stage);

    await drag(page, page.getByRole("separator", { name: "Resize layers panel" }), 80);

    expect(await widthOf(layers)).toBe(344);
    expect(await widthOf(stage)).toBe(before - 80);

    await drag(page, page.getByRole("separator", { name: "Resize properties panel" }), -60);

    expect(await widthOf(properties)).toBe(324);
    expect(await widthOf(stage)).toBe(before - 140);
  });

  test("stop at the narrowest and the widest a panel can be", async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 800 });

    const layers = page.getByRole("complementary", { name: "Layers" });
    const edge = page.getByRole("separator", { name: "Resize layers panel" });

    await drag(page, edge, -230);

    expect(await widthOf(layers)).toBe(200);

    await drag(page, edge, 900);

    expect(await widthOf(layers)).toBe(480);
  });

  test("leave the stage room when they are resized in a narrow window", async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 700 });
    await drag(page, page.getByRole("separator", { name: "Resize layers panel" }), 400);

    expect(await widthOf(page.getByRole("main"))).toBe(320);
  });

  test("resize from the keyboard, and go back to their width on a double click", async ({ page }) => {
    const layers = page.getByRole("complementary", { name: "Layers" });
    const edge = page.getByRole("separator", { name: "Resize layers panel" });

    await edge.focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");

    expect(await widthOf(layers)).toBe(296);

    await page.keyboard.press("Home");

    expect(await widthOf(layers)).toBe(200);

    await edge.dblclick();

    expect(await widthOf(layers)).toBe(264);
  });

  test("give back the width they had when Escape is pressed in the middle of a drag", async ({ page }) => {
    const layers = page.getByRole("complementary", { name: "Layers" });
    const box = (await page.getByRole("separator", { name: "Resize layers panel" }).boundingBox())!;

    await page.mouse.move(box.x + 4, 300);
    await page.mouse.down();
    await page.mouse.move(box.x + 104, 300, { steps: 4 });

    expect(await widthOf(layers)).toBe(364);

    await page.keyboard.press("Escape");
    await page.mouse.move(box.x + 204, 300, { steps: 4 });
    await page.mouse.up();

    expect(await widthOf(layers)).toBe(264);
  });

  test("stay as they were left after the page is loaded again", async ({ page }) => {
    await drag(page, page.getByRole("separator", { name: "Resize layers panel" }), 72);
    await page.getByRole("button", { name: "Toggle properties panel" }).click();

    await page.reload();

    await expect(page.getByRole("complementary", { name: "Layers" })).toBeVisible();
    expect(await widthOf(page.getByRole("complementary", { name: "Layers" }))).toBe(336);
    await expect(page.getByRole("complementary", { name: "Properties" })).toBeHidden();
    await expect(page.getByRole("button", { name: "Toggle properties panel" })).toHaveAttribute("aria-pressed", "false");

    await page.getByRole("button", { name: "Toggle properties panel" }).click();
    await page.reload();

    await expect(page.getByRole("complementary", { name: "Properties" })).toBeVisible();
    expect(await widthOf(page.getByRole("complementary", { name: "Properties" }))).toBe(264);
  });

  test("keep all that is in the properties within reach at their narrowest", async ({ page }) => {
    await setTextDraws(page, [
      { name: "Title", text: "Score" },
      { name: "Logo", font: 4, text: "LD_SPAC:white", textSize: { x: 40, y: 40 } },
      { name: "Car", font: 5, textSize: { x: 100, y: 60 }, preview: { model: 411, rotation: { x: -15, y: 0, z: -35 }, zoom: 1, vehicleColors: [79, 1] } },
    ]);

    const panel = page.getByRole("complementary", { name: "Properties" });

    await panel.getByRole("separator").focus();
    await page.keyboard.press("Home");
    expect(await widthOf(panel)).toBe(200);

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

  test("open at their defaults when what the browser kept cannot be read", async ({ page }) => {
    await page.evaluate(() => localStorage.setItem("satd.settings", "{\"version\":1,\"panels\":{\"layers\":{\"wid"));
    await page.reload();

    expect(await widthOf(page.getByRole("complementary", { name: "Layers" }))).toBe(264);
    await expect(page.getByRole("complementary", { name: "Properties" })).toBeVisible();

    await page.evaluate(() => localStorage.setItem("satd.settings", JSON.stringify({ version: 0, layers: 999 })));
    await page.reload();

    expect(await widthOf(page.getByRole("complementary", { name: "Layers" }))).toBe(264);
  });
});
