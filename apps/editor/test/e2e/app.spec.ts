import { expect, test } from "@playwright/test";

import { renameDocument } from "./helpers/project.helper.ts";



test.describe("the editor", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("status")).toBeVisible();
  });

  test("opens under its name", async ({ page }) => {
    await expect(page).toHaveTitle("SATD");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("SATD");
  });

  test("opens with its frame: the top bar, both panels around the stage, and the status bar", async ({ page }) => {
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
    expect(middle!.x).toBe(264);
    expect(right!.x).toBe(middle!.x + middle!.width);
    expect(right!.width).toBe(264);
    expect(right!.x + right!.width).toBe(page.viewportSize()!.width);
  });

  test("opens with an empty document that has a name, and nothing to undo", async ({ page }) => {
    await expect(page.getByRole("button", { name: "Document Untitled" })).toBeVisible();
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
    // The name of the project is what gives way when there is no room for all of it.
    await renameDocument(page, "The panels of every player");
    await page.setViewportSize({ width: 720, height: 450 });

    const banner = page.getByRole("banner");
    const controls = banner.getByRole("button").or(banner.getByRole("textbox"));
    const boxes = await controls.evaluateAll(elements => elements.map((element) => {
      const { left, right } = element.getBoundingClientRect();

      return { left, right };
    }));

    expect(boxes.length).toBeGreaterThan(8);

    // The zoom field and the button of its menu share the one border between them, a pixel wide.
    for (const [index, box] of boxes.entries()) {
      expect(box.left).toBeGreaterThanOrEqual(index === 0 ? 0 : boxes[index - 1]!.right - 1);
      expect(box.right).toBeLessThanOrEqual(720);
    }

    await expect(banner.getByRole("button", { name: "New", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("SATD");
  });

  test("names each button in a tooltip, with its shortcut", async ({ page }) => {
    await page.getByRole("button", { name: "Undo" }).hover();

    await expect(page.getByText(/^Undo(Ctrl\+Z|⌘Z)$/)).toBeVisible();

    await page.getByRole("banner").getByRole("button", { name: "Toggle layers panel" }).hover();

    await expect(page.getByText(/^Toggle layers panel(Ctrl\+Shift\+1|⇧⌘1)$/)).toBeVisible();
  });

  test("reaches every control of the top bar with the keyboard, in order", async ({ page }) => {
    const banner = page.getByRole("banner");

    await page.keyboard.press("Tab");
    await expect(banner.getByRole("button", { name: "Document Untitled" })).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(banner.getByRole("button", { name: "Undo" })).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(banner.getByRole("button", { name: "Redo" })).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(banner.getByRole("button", { name: "Edit" })).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(banner.getByRole("button", { name: "Hand tool" })).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(banner.getByRole("button", { name: "New", exact: true })).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(banner.getByRole("button", { name: "Command menu" })).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(banner.getByRole("button", { name: "View" })).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(banner.getByRole("button", { name: /^Target screen/ })).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(banner.getByRole("textbox", { name: "Zoom" })).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(banner.getByRole("button", { name: "Zoom menu" })).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(banner.getByRole("button", { name: "Toggle layers panel" })).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(page.getByRole("complementary", { name: "Layers" })).toBeHidden();
  });
});
