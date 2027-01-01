import type { Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { SCENES } from "../../src/core/consts/scene.const.ts";
import { command } from "./helpers/menu.helper.ts";
import { readPixels } from "./helpers/pixels.helper.ts";
import { openEditor, toast, waitUntilSaved } from "./helpers/project.helper.ts";



/**
 * @description
 * Two of the pictures of San Andreas the editor comes with
 */
const [FIRST, SECOND] = [SCENES[0]!, SCENES[1]!];

/**
 * @description
 * Tell how much of the middle of the game's screen is not black, from 0 to 1
 *
 * @param page - The page the editor is on
 * @returns The share of the pixels
 */
async function readLight(page: Page): Promise<number> {
  const size = await page.evaluate<{ width: number; height: number }>("(({ width, height }) => ({ width, height }))(document.querySelector('canvas[data-layer=\"content\"]'))");
  const pixels = await readPixels(page, "content", { x: Math.round(size.width / 2) - 50, y: Math.round(size.height / 2) - 50, width: 100, height: 100 });

  return Array.from({ length: pixels.length / 4 }, (_, index) => pixels.slice(index * 4, index * 4 + 3).some(value => value > 8)).filter(Boolean).length / (pixels.length / 4);
}

test.describe("the pictures of San Andreas behind a screen", () => {
  // They can be taken out, and the editor is whole without them.
  test.skip(SCENES.length < 2, "This version comes with no two of them");

  let fetched: Array<string>;

  test.beforeEach(async ({ page }) => {
    fetched = [];
    page.on("request", (request) => {
      const [, name] = /\/backgrounds\/([^/]+\.webp)$/.exec(request.url()) ?? [];

      if (name !== undefined) {
        fetched.push(name);
      }
    });
    await openEditor(page);
  });

  test("are picked by a small picture of each, and only the one that is picked is fetched", async ({ page }) => {
    const panel = page.getByRole("complementary", { name: "Properties" });

    await panel.getByRole("combobox", { name: "Background" }).click();
    await page.getByRole("option", { name: "Picture" }).click();

    const pictures = panel.getByRole("group", { name: "Pictures" });

    await expect(pictures.getByRole("button")).toHaveCount(SCENES.length + 1);
    expect(await pictures.locator("img").evaluateAll(images => images.length)).toBe(SCENES.length);
    await expect.poll(async () => page.evaluate("[...document.querySelectorAll('[aria-label=\"Pictures\"] img')].every(image => image.complete && image.naturalWidth === 192)")).toBe(true);
    expect(fetched).toEqual([]);
    expect(await readLight(page)).toBe(0);

    await pictures.getByRole("button", { name: SECOND.title, exact: true }).click();
    await expect(pictures.getByRole("button", { name: SECOND.title, exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect.poll(async () => readLight(page)).toBeGreaterThan(0.9);
    expect(fetched).toEqual([`${SECOND.name}.webp`]);

    // The project has it by its name, and shows it again.
    await waitUntilSaved(page);
    await page.reload();
    await expect(pictures.getByRole("button", { name: SECOND.title, exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect.poll(async () => readLight(page)).toBeGreaterThan(0.9);
  });

  test("are in the command menu by name", async ({ page }) => {
    await command(page, FIRST.title.toLowerCase(), new RegExp(FIRST.title));
    await expect.poll(async () => readLight(page)).toBeGreaterThan(0.5);
    expect(fetched).toEqual([`${FIRST.name}.webp`]);
  });

  test("give way to a color that is picked while one is still on its way", async ({ page }) => {
    let arrive: () => void = () => {};
    const isWaiting = new Promise<void>((resolve) => {
      arrive = resolve;
    });

    await page.evaluate("window.__SATD__.view.getState().setBackground({ kind: 'picture', color: 255 })");
    await page.route(`**/backgrounds/${SECOND.name}.webp`, async (route) => {
      await isWaiting;
      await route.continue();
    });

    const picture = page.getByRole("button", { name: SECOND.title, exact: true });

    await picture.click();
    await expect(picture).toHaveAttribute("aria-busy", "true");
    await page.getByRole("combobox", { name: "Background" }).click();
    await page.getByRole("option", { name: "White" }).click();

    const [response] = await Promise.all([page.waitForResponse(`**/backgrounds/${SECOND.name}.webp`), arrive()]);

    await response.finished();
    await page.getByRole("combobox", { name: "Background" }).click();
    await page.getByRole("option", { name: "Picture" }).click();
    await expect(page.getByRole("button", { pressed: true, name: SECOND.title, exact: true })).toHaveCount(0);
    await expect(page.locator("[data-slot=background-picture]")).toHaveText("None");
  });

  test("leave what lies there when one cannot be fetched, say so, and come once they can", async ({ page }) => {
    await page.route(`**/backgrounds/${SECOND.name}.webp`, async route => route.abort());
    await command(page, SECOND.title.toLowerCase(), new RegExp(SECOND.title));
    await expect(toast(page, `The picture of ${SECOND.title} could not be loaded.`)).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Background" })).toHaveText("Black");

    await page.unroute(`**/backgrounds/${SECOND.name}.webp`);
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByRole("button", { name: SECOND.title, exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect.poll(async () => readLight(page)).toBeGreaterThan(0.9);
  });
});
