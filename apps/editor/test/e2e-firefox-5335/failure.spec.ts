import type { Locator, Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { expectAccessible } from "./helpers/access.helper.ts";
import { layer, readTextDraws, setTextDraws } from "./helpers/document.helper.ts";
import { onTab, openEditor, openSettings, renameDocument, tab, waitUntilSaved } from "./helpers/project.helper.ts";



/**
 * @description
 * Have a component of the editor throw as it is drawn: the status bar counts the issues, and is given none to count.
 * The tests alone can do that, through the stores they are handed.
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once the editor is gone from the window
 */
async function breakEditor(page: Page): Promise<void> {
  await page.evaluate("window.__SATD__.issues.setState({ issues: null })");
  await expect(page.getByRole("application", { name: "Canvas" })).toHaveCount(0);
}

/**
 * @description
 * Find what stands in the window in place of the editor
 *
 * @param page - The page
 * @returns The screen
 */
function failure(page: Page): Locator {
  return page.getByRole("alertdialog", { name: "Something went wrong" });
}

test.describe("an editor that cannot be drawn", () => {
  test("says so with the focus on what reloads the page, and has everything after that, what was changed a moment before included", async ({ page }) => {
    await openEditor(page);
    await setTextDraws(page, [{ name: "Title", text: "Hello" }]);
    await waitUntilSaved(page);
    await setTextDraws(page, [{ name: "Title", text: "Hello" }, { name: "Last", text: "A moment ago" }]);
    await breakEditor(page);

    await expect(failure(page)).toHaveAccessibleDescription("The editor stopped. What was saved is kept in this browser, and shows again once the page is reloaded. If that stops it again, open an empty project: yours stays on its tab.");
    await expect(failure(page).getByRole("button", { name: "Reload" })).toBeFocused();
    await expect(failure(page).getByRole("link", { name: "Report it on GitHub" })).toHaveAttribute("href", "https://github.com/eoussama/satd");

    await Promise.all([page.waitForEvent("load"), page.keyboard.press("Enter")]);

    await expect(layer(page, "Last")).toBeVisible();
    expect((await readTextDraws(page)).map(({ name, text }) => [name, text])).toEqual([["Title", "Hello"], ["Last", "A moment ago"]]);
  });

  test("goes on keeping the project though the page is only closed and opened again", async ({ page }) => {
    await openEditor(page);
    await setTextDraws(page, [{ name: "Title", text: "Hello" }]);
    await breakEditor(page);
    await expect(failure(page)).toBeVisible();
    await page.goto("about:blank");
    await openEditor(page);

    await expect(layer(page, "Title")).toBeVisible();
  });

  test("has a way out of a project that stops the editor every time, which stays on its tab", async ({ page }) => {
    await openEditor(page);
    await setTextDraws(page, [{ name: "Title", text: "Hello" }]);
    await renameDocument(page, "Speedometer");
    await breakEditor(page);
    await Promise.all([page.waitForEvent("load"), failure(page).getByRole("button", { name: "Open an empty project" }).click()]);

    await expect(onTab(page)).toHaveText("Untitled");
    await expect(layer(page, "Title")).toHaveCount(0);

    await tab(page, "Speedometer").click();

    await expect(layer(page, "Title")).toBeVisible();
  });

  for (const colorScheme of ["dark", "light"] as const) {
    test.describe(`in the ${colorScheme} look`, () => {
      test.use({ colorScheme });

      test("can be read and worked by everybody, also where a dialog was open", async ({ page }) => {
        // Nothing is measured in the middle of fading in.
        await page.emulateMedia({ reducedMotion: "reduce" });
        await openEditor(page);
        await openSettings(page);
        await breakEditor(page);

        await expect(failure(page)).toBeVisible();
        await expect(page.getByRole("dialog")).toHaveCount(0);
        expect(await page.evaluate("document.documentElement.dataset.look")).toBe(colorScheme);
        await expectAccessible(page, "what stands in place of the editor");

        await page.keyboard.press("Shift+Tab");
        await expect(failure(page).getByRole("button", { name: "Open an empty project" })).toBeFocused();
        await page.keyboard.press("Shift+Tab");
        await expect(failure(page).getByRole("link", { name: "Report it on GitHub" })).toBeFocused();
        await page.keyboard.press("Tab");
        await page.keyboard.press("Tab");
        await expect(failure(page).getByRole("button", { name: "Reload" })).toBeFocused();
        await expect(failure(page).getByRole("button", { name: "Reload" })).toHaveCSS("outline-style", "solid");
      });
    });
  }
});
