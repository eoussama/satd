import { expect, test } from "@playwright/test";

import { buildDictionary, buildGameFiles, buildSprite } from "../../src/test/game.ts";
import { addTextDraw } from "./helpers/document.helper.ts";
import { dropFolder, gameCanvas, giveDirectoryPicker, giveFolder, playGame, removeFolder, viewStatus, writeFolder, writeGameFolder } from "./helpers/game.helper.ts";
import { closeSettings, openEditor, openSettings, toast } from "./helpers/project.helper.ts";



const folders: Array<string> = [];
let game = "";

test.describe("the game's files", () => {
  test.beforeAll(async () => {
    game = await writeGameFolder();
    folders.push(game);
  });

  test.afterAll(async () => {
    await Promise.all(folders.map(removeFolder));
  });

  test.beforeEach(async ({ page }) => {
    await openEditor(page);
  });

  test.describe("before any are known", () => {
    test("the stage says once that it shows the outline view, with the way to hand the files over", async ({ page }) => {
      const notice = page.getByRole("note", { name: "Outline view" });

      await expect(notice).toContainText("This is the outline view. SATD ships nothing of the game's");
      await expect(viewStatus(page)).toHaveText("Outline · no game files");
      await expect(gameCanvas(page)).toBeHidden();

      await notice.getByRole("button", { name: "Game files" }).click();
      await expect(page.getByRole("dialog", { name: "Settings" }).getByRole("heading", { name: "Game files", level: 2 })).toBeVisible();
      await closeSettings(page);

      await notice.getByRole("button", { name: "Dismiss" }).click();
      await expect(notice).toHaveCount(0);

      // Sent away, it stays away: on the next visit the status bar alone says which view shows.
      await page.reload();
      await expect(viewStatus(page)).toHaveText("Outline · no game files");
      await expect(notice).toHaveCount(0);
    });

    test("the notice of the stage holds its words and its buttons however narrow the stage is", async ({ page }) => {
      const notice = page.getByRole("note", { name: "Outline view" });

      for (const width of [1440, 1024, 720]) {
        await page.setViewportSize({ width, height: 700 });

        for (const name of ["Game files", "Dismiss"]) {
          await expect.poll(async () => {
            const [outer, inner] = [await notice.boundingBox(), await notice.getByRole("button", { name }).boundingBox()];

            return outer !== null && inner !== null && inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height;
          }).toBe(true);
        }
      }
    });

    test("the notice of the stage is one line in a low window, so that it leaves the stage to the TextDraws", async ({ page }) => {
      const notice = page.getByRole("note", { name: "Outline view" });

      for (const width of [1440, 1024, 720]) {
        await page.setViewportSize({ width, height: 450 });
        await expect.poll(async () => (await notice.boundingBox())!.height).toBeLessThan(32);
        await expect(notice.getByRole("button", { name: "Game files" })).toBeInViewport({ ratio: 1 });
        await expect(notice.getByRole("button", { name: "Dismiss" })).toBeInViewport({ ratio: 1 });

        // Nothing of its line is cut off, on the narrowest stage as well.
        await expect(notice.locator("p:visible")).toContainText("Outline view.");
        expect(await notice.locator("p:visible").evaluate(words => words.scrollWidth <= words.clientWidth)).toBe(true);
      }
    });

    test("the settings say why the files are asked for, and offer every way to give them the browser has", async ({ page }) => {
      const dialog = await openSettings(page, "Game files");
      // Chrome and Edge alone have a picker that gives a folder for good.
      const pickers = await page.evaluate<boolean>("'showDirectoryPicker' in window") ? 1 : 0;

      await expect(dialog.getByText("SATD ships nothing of the game's.")).toBeVisible();
      await expect(dialog.getByText("Nothing of them is uploaded, and nothing leaves this computer.")).toBeVisible();
      await expect(dialog.getByText("Drop the folder")).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Choose folder" })).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Choose files" })).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Pick folder" })).toHaveCount(pickers);
      await expect(dialog.getByText("Chrome and Edge refuse a folder under Program Files")).toHaveCount(pickers);
    });

    test("the status bar opens the settings on the game's files", async ({ page }) => {
      await viewStatus(page).click();

      await expect(page.getByRole("dialog", { name: "Settings" }).getByRole("heading", { name: "Game files", level: 2 })).toBeVisible();
    });
  });

  test.describe("a folder given through the folder input", () => {
    test("is read, and what was found is said part by part", async ({ page }) => {
      const dialog = await giveFolder(page, game);
      const parts = dialog.locator("[data-slot=game-part]");

      await expect(parts).toHaveCount(6);
      await expect(parts.nth(0)).toContainText("Glyph widths");
      await expect(parts.nth(0)).toHaveAttribute("data-state", "found");
      await expect(parts.nth(1)).toContainText("Font sheets");
      await expect(parts.nth(1)).toHaveAttribute("data-state", "found");
      // A part of which the folder has some and lacks some says how much it has, and what it lacks in the words of the game package.
      await expect(parts.nth(2)).toContainText("Sprite libraries");
      await expect(parts.nth(2)).toContainText("2 files");
      await expect(parts.nth(2)).toHaveAttribute("data-state", "partial");
      await expect(parts.nth(2)).toContainText("models/particle.txd was not found.");
      await expect(parts.nth(3)).toContainText("Button pictures");
      await expect(parts.nth(3)).toHaveAttribute("data-state", "found");

      // What the folder has nothing of says so, with what the editor does without it.
      await expect(parts.nth(4)).toContainText("SA-MP sprite libraries");
      await expect(parts.nth(4)).toHaveAttribute("data-state", "missing");
      await expect(parts.nth(4).locator("p")).not.toBeEmpty();
      await expect(parts.nth(5)).toContainText("Models");
      await expect(parts.nth(5)).toHaveAttribute("data-state", "missing");

      await expect(dialog.locator("[data-slot=game-summary]")).toContainText("Read from GTA San Andreas");
      await expect(dialog.locator("[data-slot=game-summary]")).toContainText("5 files");
      await expect(dialog.locator("[data-slot=game-summary]")).toContainText("kept in this browser.");
      await expect(toast(page, "Your game's files were read.")).toBeVisible();
    });

    test("turns the game view on", async ({ page }) => {
      await playGame(page, game);

      await expect(viewStatus(page)).toHaveText("Game · modified fonts");
      await expect(gameCanvas(page)).toBeVisible();
      await expect(page.getByRole("note", { name: "Outline view" })).toHaveCount(0);
    });

    test("is kept: the next visit starts with the files, without the folder", async ({ page }) => {
      await playGame(page, game);
      await page.reload();

      await expect(viewStatus(page)).toHaveText("Game · modified fonts");
      await expect(gameCanvas(page)).toBeVisible();

      const dialog = await openSettings(page, "Game files");

      await expect(dialog.locator("[data-slot=game-part]")).toHaveCount(6);
      await expect(dialog.locator("[data-slot=game-summary]")).toContainText("Read from GTA San Andreas");
      await expect(dialog.getByRole("button", { name: "Read again" })).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Use another folder" })).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Forget the files" })).toBeVisible();
    });

    test("is told of when the browser let go of it while the editor was open, and is had back by giving it again", async ({ page }) => {
      await playGame(page, game);
      await page.reload();
      await expect(viewStatus(page)).toHaveText("Game · modified fonts");

      // A browser that runs short of room deletes what a site keeps, and tells nobody.
      await page.evaluate(`new Promise((resolve, reject) => {
        const opening = indexedDB.open("satd");

        opening.onerror = () => reject(opening.error);
        opening.onsuccess = () => {
          const deleting = opening.result.transaction("game", "readwrite");

          deleting.objectStore("game").clear();
          deleting.oncomplete = () => resolve(opening.result.close());
        };
      })`);
      await addTextDraw(page, "Sprite");

      const said = toast(page, "models/hud.txd could not be read. This browser no longer keeps it. Read your game folder again to have it back.");

      await expect(said).toBeVisible();
      await said.getByText("Game files", { exact: true }).click();

      const dialog = page.getByRole("dialog", { name: "Settings" });
      const problem = dialog.locator("[data-slot=game-part]", { hasText: "Sprite libraries" }).getByText("models/hud.txd could not be read. This browser no longer keeps it.");

      await expect(problem).toHaveCount(1);

      await dialog.getByRole("button", { name: "Read again" }).click();
      await dialog.getByLabel("Game folder", { exact: true }).setInputFiles(game);

      await expect(toast(page, /^Your game folder was read again\./)).toBeVisible();
      await expect(problem).toHaveCount(0);
      await expect(said).toHaveCount(0);
      await page.reload();
      await expect(viewStatus(page)).toHaveText("Game · modified fonts");
    });

    test("is read again when asked, and the editor says that nothing had changed", async ({ page }) => {
      const dialog = await giveFolder(page, game);

      // The folder came through an input, so the browser kept no way back into it: it is asked for again.
      await dialog.getByRole("button", { name: "Read again" }).click();
      await expect(dialog.getByText("Each file is held against the one that is kept.")).toBeVisible();
      await dialog.getByLabel("Game folder", { exact: true }).setInputFiles(game);

      await expect(toast(page, "Your game folder was read again. Nothing in it has changed since the last time.")).toBeVisible();
    });

    test("gives way to another folder, whose files take the place of the ones that were kept", async ({ page }) => {
      const files = buildGameFiles();

      files.delete("models/txd/LD_TEST.txd");

      const other = await writeFolder(files, "Another game");

      folders.push(other);

      const dialog = await giveFolder(page, game);

      await dialog.getByRole("button", { name: "Use another folder" }).click();
      await expect(dialog.getByText("The files of the folder you give take the place of everything that is kept.")).toBeVisible();
      await dialog.getByLabel("Game folder", { exact: true }).setInputFiles(other);

      await expect(dialog.locator("[data-slot=game-summary]")).toContainText("Read from Another game");
      await expect(dialog.locator("[data-slot=game-summary]")).toContainText("4 files");
      await expect(dialog.locator("[data-slot=game-part]").nth(2)).toContainText("1 file");
    });

    test("is known in every window that is open, and forgotten in all of them", async ({ page, context }) => {
      const other = await context.newPage();

      await openEditor(other);
      await expect(viewStatus(other)).toHaveText(/^Outline/);

      const dialog = await giveFolder(page, game);

      await expect(viewStatus(other)).toHaveText(/^Game/);
      await dialog.getByRole("button", { name: "Forget the files" }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: "Forget" }).click();
      await expect(viewStatus(other)).toHaveText(/^Outline/);
    });

    test("is forgotten when asked, and the editor draws in outline again", async ({ page }) => {
      const dialog = await giveFolder(page, game);

      await dialog.getByRole("button", { name: "Forget the files" }).click();
      await page.getByRole("alertdialog", { name: "Forget the game's files?" }).getByRole("button", { name: "Forget" }).click();

      await expect(toast(page, "This browser forgot the game's files.")).toBeVisible();
      await expect(dialog.getByRole("heading", { name: "What was found" })).toHaveCount(0);
      await expect(dialog.getByRole("button", { name: "Choose folder" })).toBeVisible();
      await expect(viewStatus(page)).toHaveText("Outline · no game files");

      // Nothing of them is left in the browser.
      await page.reload();
      await expect(viewStatus(page)).toHaveText("Outline · no game files");
      await expect(gameCanvas(page)).toBeHidden();
    });
  });

  test.describe("a folder dropped on the window", () => {
    test("is read wherever it is dropped, and turns the game view on", async ({ page }) => {
      await dropFolder(page, game);

      await expect(toast(page, "Your game's files were read.")).toBeVisible();
      await expect(viewStatus(page)).toHaveText("Game · modified fonts");
      await expect(gameCanvas(page)).toBeVisible();

      const dialog = await openSettings(page, "Game files");

      await expect(dialog.locator("[data-slot=game-summary]")).toContainText("Read from GTA San Andreas");
      await expect(dialog.locator("[data-slot=game-summary]")).toContainText("5 files");
    });

    test("adds to the files that are kept, as a server's own sprite library does", async ({ page }) => {
      await playGame(page, game);

      const library = await writeFolder(new Map([["LD_MORE.txd", buildDictionary([buildSprite("star", 8, [255, 255, 0, 255], [0, 0, 0, 255])])]]), "Downloads");

      folders.push(library);
      await dropFolder(page, `${library}/LD_MORE.txd`);

      await expect(toast(page, "Your game folder was read again. 1 file is new since the last time. The editor draws with it now.")).toBeVisible();

      const dialog = await openSettings(page, "Game files");

      await expect(dialog.locator("[data-slot=game-summary]")).toContainText("Read from GTA San Andreas");
      await expect(dialog.locator("[data-slot=game-summary]")).toContainText("6 files");
      await expect(dialog.locator("[data-slot=game-part]").nth(2)).toContainText("3 files");
    });
  });

  test.describe("a folder picked with the directory picker", () => {
    test("is read, and read again on a later visit without being picked again", async ({ page }) => {
      await giveDirectoryPicker(page, buildGameFiles());

      const dialog = await openSettings(page, "Game files");

      await dialog.getByRole("button", { name: "Pick folder" }).click();
      await expect(dialog.locator("[data-slot=game-summary]")).toContainText("5 files");
      await expect(viewStatus(page)).toHaveText("Game · modified fonts");

      // The browser kept a handle of the folder, so reading it again asks for nothing.
      await page.reload();
      await openSettings(page, "Game files");
      await dialog.getByRole("button", { name: "Read again" }).click();

      await expect(toast(page, "Your game folder was read again. Nothing in it has changed since the last time.")).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Pick folder" })).toHaveCount(0);
    });

    test("says why the browser refused it, and leaves the other ways", async ({ page }) => {
      await page.evaluate(`window.showDirectoryPicker = async () => {
        throw new DOMException("The folder cannot be opened.", "SecurityError");
      }`);

      const dialog = await openSettings(page, "Game files");

      await dialog.getByRole("button", { name: "Pick folder" }).click();

      await expect(dialog.getByRole("alert")).toHaveText("The folder could not be opened. The browser did not let SATD use it.");
      await expect(dialog.getByRole("button", { name: "Choose folder" })).toBeEnabled();
    });
  });

  test.describe("a folder that is not the game's, or is broken", () => {
    test("says that nothing the editor reads was found in a folder of other things, and keeps nothing", async ({ page }) => {
      const photos = await writeFolder(new Map([["summer/photo.jpg", Uint8Array.from([255, 216, 255])], ["notes.txt", Uint8Array.from([104, 105])]]), "Holiday");

      folders.push(photos);

      const dialog = await giveFolder(page, photos);

      await expect(dialog.getByRole("alert")).toHaveText(/^Nothing the editor reads was found there\./);
      await expect(dialog.getByRole("heading", { name: "What was found" })).toHaveCount(0);
      await expect(viewStatus(page)).toHaveText("Outline · no game files");
    });

    test("leaves the game that is known alone when the game would read none of its files, and says what is wrong", async ({ page }) => {
      const stray = await writeFolder(new Map([["maps/roads.txd", Uint8Array.from([1, 2, 3])]]), "Server");

      folders.push(stray);

      const dialog = await giveFolder(page, game);

      await dialog.getByRole("button", { name: "Use another folder" }).click();
      await dialog.getByLabel("Game folder", { exact: true }).setInputFiles(stray);

      await expect(dialog.getByRole("alert")).toHaveText(/^None of the files found there is one the game reads\. .*roads\.txd is not a texture dictionary the game reads\./);
      await expect(dialog.locator("[data-slot=game-summary]")).toContainText("Read from GTA San Andreas");
      await expect(viewStatus(page)).toHaveText("Game · modified fonts");
    });

    test("says what is wrong with a file the game would not read, and goes on with the rest", async ({ page }) => {
      const files = buildGameFiles();

      // The dictionary of the font sheets is cut short, as a download that did not finish is.
      files.set("models/fonts.txd", files.get("models/fonts.txd")!.slice(0, 64));

      const broken = await writeFolder(files);

      folders.push(broken);

      const dialog = await giveFolder(page, broken);
      const sheets = dialog.locator("[data-slot=game-part]").nth(1);

      await expect(sheets).toContainText("Font sheets");
      await expect(sheets).toHaveAttribute("data-state", "broken");
      await expect(sheets.locator("p.text-destructive")).not.toBeEmpty();
      await expect(dialog.locator("[data-slot=game-part]").nth(0)).toHaveAttribute("data-state", "found");
      await expect(dialog.locator("[data-slot=game-part]").nth(2)).toContainText("2 files");

      // The widths were read, so text is laid out with them, and drawn in outline for want of its sheets.
      await closeSettings(page);
      await addTextDraw(page, "Text");
      await expect(viewStatus(page)).toHaveText("Game · no font sheets");
    });
  });
});
