import type { BrowserContext, Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { TIP_PAUSE, TIP_THANKS } from "../../src/core/consts/support.const.ts";
import { addTextDraw } from "./helpers/document.helper.ts";
import { command } from "./helpers/menu.helper.ts";
import { closeSettings, openEditor, openSettings, pickFromMenu, toast, withoutFilePickers } from "./helpers/project.helper.ts";
import { startPage } from "./helpers/start.helper.ts";
import { download, haveUsed, readUse, reminder, setInstalled, waitForReminder } from "./helpers/support.helper.ts";
import { setupDialog } from "./helpers/visit.helper.ts";



/**
 * @description
 * Where a tip is left
 */
const TIP_PAGE = "https://to.ouss.es/tip";

/**
 * @description
 * A day at noon, and how long one is
 */
const [NOON, DAY] = [new Date(2027, 0, 10, 12), 24 * 60 * 60 * 1000];

/**
 * @description
 * Answer for the web, which no test goes to
 *
 * @param context - The browser
 * @returns A promise that settles once it does
 */
async function standInForWeb(context: BrowserContext): Promise<void> {
  await context.route(/^https:/, async route => route.fulfill({ contentType: "text/html", body: "<title>The web</title>" }));
}

/**
 * @description
 * Open the editor again in the window it is in
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once it shows
 */
async function reopen(page: Page): Promise<void> {
  await page.reload();
  await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
}

/**
 * @description
 * Read where the middle of the search is
 *
 * @param page - The page the editor is on
 * @returns Its middle, in pixels from the edge of the window
 */
async function readMiddle(page: Page): Promise<number> {
  const { x, width } = (await page.getByRole("button", { name: "Search or do anything" }).boundingBox())!;

  return x + width / 2;
}

test.describe("the window of the editor once it is installed", () => {
  for (const [width, height] of [[1440, 900], [1024, 700], [1000, 700], [1000, 500], [600, 500]] as const) {
    test(`leaves the logo and the name to its title bar, and has all else where it was, at ${width} by ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await openEditor(page);

      const banner = page.getByRole("banner");
      const file = banner.getByRole("button", { name: "File", exact: true });
      const heading = page.getByRole("heading", { level: 1 });
      const readGap = async (): Promise<number> => (await banner.getByRole("button", { name: "Edit", exact: true }).boundingBox())!.x - (await file.boundingBox())!.x;
      const gap = await readGap();

      // A window of its own with a title bar is meant, whether or not it has buttons of the browser as well, and none in full screen, which has no title bar.
      expect(await setInstalled(page, false)).toEqual(["(display-mode: standalone), (display-mode: minimal-ui)"]);
      await expect(banner.locator("img")).toBeVisible();
      await expect(heading).toHaveText("SATD");

      await setInstalled(page, true);
      await expect(banner.locator("img")).toBeHidden();
      await expect(banner.getByRole("separator")).toHaveCount(width < 1024 ? 0 : 2);
      expect((await file.boundingBox())!.x).toBe(8);
      expect(await readGap()).toBe(gap);
      // A screen reader still has the name, once, and nobody sees it.
      await expect(heading).toHaveText("SATD");
      expect((await heading.boundingBox())!.width).toBeLessThanOrEqual(1);

      if (width >= 640) {
        expect(await readMiddle(page)).toBeCloseTo(width / 2, 0);
      }

      await setInstalled(page, false);
      await expect(banner.locator("img")).toBeVisible();

      if (width >= 640) {
        expect(await readMiddle(page)).toBeCloseTo(width / 2, 0);
      }
    });
  }

  test("still says what it is where that is asked for", async ({ page }) => {
    await openEditor(page);
    await setInstalled(page, true);

    const settings = await openSettings(page, "About");

    await expect(settings.locator("img")).toBeVisible();
    await expect(settings.getByText("San Andreas Textdraw Editor", { exact: true })).toBeVisible();
  });

  test("is one of its own in a real window of an app, and none in full screen", async ({ baseURL, browserName, playwright }) => {
    test.skip(browserName !== "chromium", "Only Chrome can be told to open a page as an app.");

    const context = await playwright.chromium.launchPersistentContext("", { channel: "chromium", args: [`--app=${baseURL}/`], serviceWorkers: "block", viewport: { width: 1280, height: 720 } });
    const page = context.pages()[0]!;

    // Nobody was in this browser before.
    await setupDialog(page).getByRole("button", { name: "Skip" }).click();
    await expect(startPage(page)).toBeVisible();

    const logo = page.getByRole("banner").locator("img");
    const developer = await context.newCDPSession(page);
    const { windowId } = await developer.send("Browser.getWindowForTarget");

    await expect(logo).toBeHidden();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("SATD");

    await developer.send("Browser.setWindowBounds", { windowId, bounds: { windowState: "fullscreen" } });
    await expect(logo).toBeVisible();

    await developer.send("Browser.setWindowBounds", { windowId, bounds: { windowState: "normal" } });
    await expect(logo).toBeHidden();
    await context.close();
  });
});

test.describe("the link to leave a tip in the top bar", () => {
  test.beforeEach(async ({ page, context }) => {
    await standInForWeb(context);
    await openEditor(page);
  });

  test("is in words in a wide window, an icon in a narrower one, and in the File menu alone in a narrow one, with a tooltip that says all of it", async ({ page }) => {
    const link = page.getByRole("banner").getByRole("link", { name: "Leave a tip" });
    const read = async (): Promise<number> => (await link.boundingBox())!.width;

    for (const [width, isInWords] of [[1920, true], [1440, true], [1439, false], [1024, false], [640, false]] as const) {
      await page.setViewportSize({ width, height: 800 });
      expect(await read() > 60, String(width)).toBe(isInWords);
      expect(await read()).toBeGreaterThanOrEqual(24);
    }

    await link.hover();
    await expect(page.locator("[data-slot=tooltip-content]")).toHaveText("Leave a tip to support SATD");

    await page.setViewportSize({ width: 639, height: 800 });
    await expect(link).toBeHidden();
    await page.getByRole("button", { name: "File", exact: true }).click();
    await page.getByRole("menuitem", { name: "Support SATD" }).click();
    await expect(page.getByRole("menuitem", { name: "Leave a tip" })).toBeVisible();
  });

  test("opens in a tab of its own, with a click and with the keyboard, and not without a network", async ({ page, context }) => {
    const link = page.getByRole("banner").getByRole("link", { name: "Leave a tip" });
    const [first] = await Promise.all([context.waitForEvent("page"), link.click()]);

    await expect(first).toHaveURL(TIP_PAGE);
    await first.close();
    await link.focus();

    const [second] = await Promise.all([context.waitForEvent("page"), page.keyboard.press("Enter")]);

    await expect(second).toHaveURL(TIP_PAGE);
    await second.close();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();

    await context.setOffline(true);
    await link.click();
    await expect(toast(page, "This opens on the web, and there is no network")).toBeVisible();
    expect(context.pages()).toHaveLength(1);
  });
});

test.describe("the last card of the tour", () => {
  test.beforeEach(async ({ page, context }) => {
    await standInForWeb(context);
    await openEditor(page);
    await command(page, "take the tour", /^Take the tour/);
  });

  test("has a link to leave a tip, which nobody opens who presses Enter through the tour", async ({ page, context }) => {
    const card = page.locator("[data-area=tour]");

    for (let step = 1; step <= 5; step++) {
      await expect(card).toContainText(`${step} of 5`);
      await expect(card.getByRole("link")).toHaveCount(step === 5 ? 1 : 0);
      await expect(card.getByRole("button", { name: step === 5 ? "Done" : "Next" })).toBeFocused();
      await page.keyboard.press("Enter");
    }

    await expect(card).toHaveCount(0);
    expect(context.pages()).toHaveLength(1);
  });

  test("does not open the page by a double click on what goes on, which the link comes under in a window zoomed to twice its size", async ({ page, context }) => {
    const card = page.locator("[data-area=tour]");

    await page.setViewportSize({ width: 640, height: 600 });

    for (let step = 1; step < 5; step++) {
      await expect(card).toContainText(`${step} of 5`);
      await card.getByRole("button", { name: "Next" }).dblclick();
      await expect(card).toContainText(`${step + 1} of 5`);
    }

    await expect(card.getByRole("link")).toBeVisible();
    await page.waitForTimeout(300);
    expect(context.pages()).toHaveLength(1);
  });

  test("keeps where it is as the link is followed, which the Tab key reaches before its buttons", async ({ page, context }) => {
    const card = page.locator("[data-area=tour]");

    for (let step = 1; step < 5; step++) {
      await expect(card.getByRole("button", { name: "Next" })).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(card).toContainText(`${step + 1} of 5`);
    }

    await expect(card).toContainText("SATD is free and open source.");
    await expect(card.getByRole("button", { name: "Done" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(card.getByRole("button", { name: "Back" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(card.getByRole("link", { name: "Leave a tip" })).toBeFocused();

    const [tip] = await Promise.all([context.waitForEvent("page"), page.keyboard.press("Enter")]);

    await expect(tip).toHaveURL(TIP_PAGE);
    await tip.close();
    await expect(card).toContainText("5 of 5");
    await card.getByRole("button", { name: "Done" }).click();
    await expect(card).toHaveCount(0);
  });
});

test.describe("the reminder that a tip can be left", () => {
  test.beforeEach(async ({ page, context }) => {
    await standInForWeb(context);
    await withoutFilePickers(page);
  });

  test("comes after the editor was used on five days and something was taken out of it three times, a moment after the last of them, and not at a start", async ({ page }) => {
    test.slow();
    await page.clock.install({ time: NOON });
    await openEditor(page);

    for (let day = 1; day <= 5; day++) {
      await addTextDraw(page, "Box");

      if (day >= 3) {
        await download(page);
      }

      if (day < 5) {
        await page.clock.fastForward(60_000);
        await expect(reminder(page)).toHaveCount(0);
        expect(await readUse(page)).toMatchObject({ days: day, uses: Math.max(0, day - 2), shownAt: null });
        await page.clock.fastForward(DAY - 60_000);
        await reopen(page);
      }
    }

    // What was saved is told first, and the reminder comes once that is gone.
    await expect(reminder(page)).toHaveCount(0);
    await waitForReminder(page);
    await expect(page.locator("[data-slot=toast]")).toHaveCount(1);
    // It takes nothing from whoever is at work.
    await expect(reminder(page).locator(":focus")).toHaveCount(0);
    expect((await readUse(page)).shownAt).not.toBeNull();

    // It goes by itself, and a start and the next export bring none for a good while.
    await page.mouse.move(2, 2);
    await page.clock.runFor(16_000);
    await expect(reminder(page)).toHaveCount(0);
    await reopen(page);
    await download(page);
    await page.clock.runFor(20_000);
    await expect(reminder(page)).toHaveCount(0);

    await page.clock.fastForward(TIP_PAUSE);
    await reopen(page);
    await page.clock.runFor(20_000);
    await expect(reminder(page)).toHaveCount(0);
    await download(page);
    await waitForReminder(page);
  });

  test("waits until nothing else goes on: a dialog, a field that is typed in, a tool, a menu", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.clock.install({ time: NOON });
    await openEditor(page);
    await addTextDraw(page, "Text");
    await haveUsed(page);

    await pickFromMenu(page, /^Export to Pawn/, "Export");
    await page.getByRole("button", { name: "Copy", exact: true }).click();
    await expect(toast(page, /^Copied the code/)).toBeVisible();
    await page.clock.runFor(20_000);
    await expect(page.locator("[data-slot=toast]")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await page.getByRole("searchbox", { name: "Find a layer" }).click();
    await page.clock.runFor(10_000);
    await expect(reminder(page)).toHaveCount(0);

    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("b");
    await page.clock.runFor(10_000);
    await expect(reminder(page)).toHaveCount(0);

    await page.keyboard.press("v");
    await page.getByRole("button", { name: "View", exact: true }).click();
    await page.clock.runFor(10_000);
    await expect(reminder(page)).toHaveCount(0);

    await page.keyboard.press("Escape");
    await page.clock.runFor(2000);
    await expect(reminder(page)).toHaveCount(0);
    await page.clock.runFor(2000);
    await expect(reminder(page)).toBeVisible();
  });

  test("lets go of it where no moment comes, and waits for the next time something is taken out of the editor", async ({ page }) => {
    await page.clock.install({ time: NOON });
    await openEditor(page);
    await haveUsed(page);
    await page.getByRole("application", { name: "Canvas" }).focus();
    await download(page);
    await openSettings(page);
    await page.clock.runFor(125_000);
    await closeSettings(page);
    await page.clock.runFor(20_000);
    await expect(reminder(page)).toHaveCount(0);
    expect((await readUse(page)).shownAt).toBeNull();

    await download(page);
    await waitForReminder(page);
  });

  test("opens the page for a tip, goes with that, and does not come again for half a year", async ({ page, context }) => {
    await page.clock.install({ time: NOON });
    await openEditor(page);
    await haveUsed(page);
    await page.getByRole("application", { name: "Canvas" }).focus();
    await download(page);
    await waitForReminder(page);

    const [tip] = await Promise.all([context.waitForEvent("page"), reminder(page).getByRole("button", { name: "Leave a tip" }).click()]);

    await expect(tip).toHaveURL(TIP_PAGE);
    await tip.close();
    await page.clock.runFor(1000);
    await expect(reminder(page)).toHaveCount(0);

    await page.clock.fastForward(TIP_PAUSE + DAY);
    await page.getByRole("application", { name: "Canvas" }).focus();
    await download(page);
    await page.clock.runFor(40_000);
    await expect(reminder(page)).toHaveCount(0);

    await page.clock.fastForward(TIP_THANKS - TIP_PAUSE);
    await download(page);
    await waitForReminder(page);
  });

  test("never comes again for whoever says so, also once the settings are reset", async ({ page }) => {
    await page.clock.install({ time: NOON });
    await openEditor(page);
    await haveUsed(page);
    await page.getByRole("application", { name: "Canvas" }).focus();
    await download(page);
    await waitForReminder(page);
    await reminder(page).getByRole("button", { name: "Don't remind me" }).click();
    await page.clock.runFor(1000);
    await expect(reminder(page)).toHaveCount(0);
    expect(await readUse(page)).toMatchObject({ isOff: true });

    await command(page, "reset settings", /^Reset settings/);
    await page.getByRole("alertdialog").getByRole("button", { name: "Reset settings" }).click();
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await page.clock.fastForward(2 * TIP_THANKS);
    await reopen(page);
    await addTextDraw(page, "Box");
    await download(page);
    await page.clock.runFor(20_000);
    await expect(reminder(page)).toHaveCount(0);
  });

  test("goes as the link of the top bar is followed instead", async ({ page, context }) => {
    await page.clock.install({ time: NOON });
    await openEditor(page);
    await haveUsed(page);
    await page.getByRole("application", { name: "Canvas" }).focus();
    await download(page);
    await waitForReminder(page);

    const [tip] = await Promise.all([context.waitForEvent("page"), page.getByRole("banner").getByRole("link", { name: "Leave a tip" }).click()]);

    await tip.close();
    await page.clock.runFor(1000);
    await expect(reminder(page)).toHaveCount(0);
  });

  test("goes as the preview is opened, where it would hide a part of the screen, and is not there after it", async ({ page }) => {
    await page.clock.install({ time: NOON });
    await openEditor(page);
    await haveUsed(page);
    await page.getByRole("application", { name: "Canvas" }).focus();
    await download(page);
    await waitForReminder(page);
    await page.getByRole("banner").getByRole("button", { name: "Preview" }).click();
    await expect(reminder(page)).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.clock.runFor(20_000);
    await expect(reminder(page)).toHaveCount(0);
  });

  test("goes from one window as a tip is left from another", async ({ page, context }) => {
    const other = await context.newPage();

    await openEditor(page);
    await withoutFilePickers(other);
    await openEditor(other);
    await haveUsed(other);
    await other.getByRole("application", { name: "Canvas" }).focus();
    await download(other);
    await expect(reminder(other)).toBeVisible({ timeout: 20_000 });

    const [tip] = await Promise.all([context.waitForEvent("page"), page.getByRole("banner").getByRole("link", { name: "Leave a tip" }).click()]);

    await tip.close();
    await expect(reminder(other)).toHaveCount(0);
  });
});
