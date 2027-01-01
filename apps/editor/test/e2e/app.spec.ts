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

  test("opens with its frame: the top bar, the toolbox, the stage, the properties over the layers at the right, and the status bar", async ({ page }) => {
    const layers = page.getByRole("complementary", { name: "Layers" });
    const properties = page.getByRole("complementary", { name: "Properties" });
    const stage = page.getByRole("main");

    await expect(page.getByRole("banner")).toBeVisible();
    await expect(layers.getByRole("heading", { name: "Layers" })).toBeVisible();
    await expect(properties.getByRole("heading", { name: "Properties" })).toBeVisible();
    await expect(stage).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
    await expect(page.getByText(/^v\d+\.\d+\.\d+$/)).toBeVisible();

    const [middle, upper, lower] = await Promise.all([stage.boundingBox(), properties.boundingBox(), layers.boundingBox()]);

    // The toolbox is all there is at the left. The side panel has a line at its edge, a pixel wide.
    expect(middle!.x).toBe(44);
    expect(upper!.x).toBe(middle!.x + middle!.width + 1);
    expect(upper!.x + upper!.width).toBe(page.viewportSize()!.width);
    expect(upper!.width).toBe(263);
    expect([lower!.x, lower!.width]).toEqual([upper!.x, upper!.width]);
    expect(lower!.y).toBe(upper!.y + upper!.height);
    expect(Math.abs(lower!.height - upper!.height)).toBeLessThanOrEqual(1);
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
    const controls = banner.getByRole("button").or(banner.getByRole("textbox")).or(banner.getByRole("link"));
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

    await page.getByRole("button", { name: "Toggle side panel" }).hover();

    await expect(page.getByText(/^Toggle side panel(Ctrl\+B|⌘B)$/)).toBeVisible();
  });

  test("reaches every control of the top bar with the keyboard, in order", async ({ page }) => {
    const banner = page.getByRole("banner");

    for (const name of ["File", "Edit", "View", "Undo", "Redo", "Search or do anything", "Leave a tip", "Toggle side panel", "Preview", "Export", "Settings"]) {
      await page.keyboard.press("Tab");
      await expect(banner.getByRole(name === "Leave a tip" ? "link" : "button", { name, exact: true })).toBeFocused();
    }
  });
});
