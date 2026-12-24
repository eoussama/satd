import { expect, test } from "@playwright/test";



test.describe("the editor", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("opens under its name", async ({ page }) => {
    await expect(page).toHaveTitle("EO TextDraw Editor");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("EO TextDraw Editor");
  });

  test("lays the game's screen out at 640 by 448", async ({ page }) => {
    const screen = page.getByRole("region", { name: "Game screen" });

    await expect(screen).toBeVisible();

    const box = (await screen.boundingBox())!;

    expect(box.width / box.height).toBeCloseTo(640 / 448, 2);
  });
});
