import { expect, test } from "@playwright/test";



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
    expect(left!.width).toBe(248);
    expect(middle!.x).toBe(248);
    expect(right!.x).toBe(middle!.x + middle!.width);
    expect(right!.width).toBe(248);
    expect(right!.x + right!.width).toBe(page.viewportSize()!.width);
  });

  test("opens with an empty document that has a name, and nothing to undo", async ({ page }) => {
    await expect(page.getByRole("button", { name: "Document Untitled" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Redo" })).toBeDisabled();
  });

  test("lays the game's screen out at 640 by 448, as large as the stage has room for", async ({ page }) => {
    const screen = page.getByRole("region", { name: "Game screen" });
    const stage = page.getByRole("main");

    await expect(screen).toBeVisible();

    // A stage that is taller than the screen: the screen is as wide as it can be.
    await page.setViewportSize({ width: 1024, height: 900 });

    const narrow = (await screen.boundingBox())!;
    const tall = (await stage.boundingBox())!;

    expect(narrow.width / narrow.height).toBeCloseTo(640 / 448, 2);
    expect(narrow.width).toBeCloseTo(tall.width - 64, 0);

    // A stage that is wider than the screen: the screen is as tall as it can be.
    await page.setViewportSize({ width: 1600, height: 500 });

    const short = (await screen.boundingBox())!;
    const wide = (await stage.boundingBox())!;

    expect(short.width / short.height).toBeCloseTo(640 / 448, 2);
    expect(short.height).toBeCloseTo(wide.height - 64, 0);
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
    await expect(banner.getByRole("button", { name: "Toggle layers panel" })).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(page.getByRole("complementary", { name: "Layers" })).toBeHidden();
  });
});
