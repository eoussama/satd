import { expect, test } from "@playwright/test";

import { onTab } from "./helpers/project.helper.ts";



test.describe("the editor", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("status")).toBeVisible();
  });

  test("opens under its name", async ({ page }) => {
    await expect(page).toHaveTitle("SATD");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("SATD");
  });

  test("opens with its frame: the top bar, both panels around the stage and its toolbox, and the status bar", async ({ page }) => {
    const layers = page.getByRole("complementary", { name: "Layers" });
    const properties = page.getByRole("complementary", { name: "Properties" });
    const stage = page.getByRole("main");

    await expect(page.getByRole("banner")).toBeVisible();
    await expect(layers.getByRole("heading", { name: "Layers" })).toBeVisible();
    await expect(properties.getByRole("heading", { name: "Properties" })).toBeVisible();
    await expect(stage).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
    await expect(page.getByText(/^v\d+\.\d+\.\d+$/)).toBeVisible();

    const [left, middle, right] = await Promise.all([layers.boundingBox(), stage.boundingBox(), properties.boundingBox()]);

    expect(left!.x).toBe(0);
    expect(left!.width).toBe(264);
    // The toolbox stands between them.
    expect(middle!.x).toBe(264 + 44);
    expect(right!.x).toBe(middle!.x + middle!.width);
    expect(right!.width).toBe(264);
    expect(right!.x + right!.width).toBe(page.viewportSize()!.width);
  });

  test("opens with an empty document that has a name, and nothing to undo", async ({ page }) => {
    await expect(onTab(page)).toHaveText("Untitled");
    await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Redo" })).toBeDisabled();
  });

  test("shows the game's screen on a canvas that fills the stage", async ({ page }) => {
    const screen = page.getByRole("img", { name: "Game screen" });
    const stage = page.getByRole("main");

    await expect(screen).toBeVisible();

    expect(await screen.boundingBox()).toEqual(await stage.boundingBox());

    await page.setViewportSize({ width: 1024, height: 700 });

    expect(await screen.boundingBox()).toEqual(await stage.boundingBox());
  });

  test("keeps every control of the top bar apart in a window zoomed to twice its size, and each under its name", async ({ page }) => {
    await page.setViewportSize({ width: 720, height: 450 });

    const banner = page.getByRole("banner");
    const controls = banner.getByRole("button").or(banner.getByRole("textbox"));
    const boxes = await controls.evaluateAll(elements => elements.map((element) => {
      const { left, right } = element.getBoundingClientRect();

      return { left, right };
    }));

    expect(boxes).toHaveLength(11);

    for (const [index, box] of boxes.entries()) {
      expect(box.left).toBeGreaterThanOrEqual(index === 0 ? 0 : boxes[index - 1]!.right);
      expect(box.right).toBeLessThanOrEqual(720);
    }

    await expect(banner.getByRole("button", { name: "Search or do anything" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("SATD");
  });

  test("names each button in a tooltip, with its shortcut", async ({ page }) => {
    await page.getByRole("button", { name: "Undo" }).hover();

    await expect(page.getByText(/^Undo(Ctrl\+Z|⌘Z)$/)).toBeVisible();

    await page.getByRole("button", { name: "Toggle layers panel" }).hover();

    await expect(page.getByText(/^Toggle layers panel(Ctrl\+Shift\+1|⇧⌘1)$/)).toBeVisible();
  });

  test("reaches every control of the top bar with the keyboard, in order", async ({ page }) => {
    const banner = page.getByRole("banner");

    for (const name of ["File", "Edit", "View", "Toggle layers panel", "Undo", "Redo", "Search or do anything", "Toggle properties panel", "Preview", "Export", "Settings"]) {
      await page.keyboard.press("Tab");
      await expect(banner.getByRole("button", { name, exact: true })).toBeFocused();
    }
  });
});
