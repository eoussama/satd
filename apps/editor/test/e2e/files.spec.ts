import type { Page } from "@playwright/test";

import { Buffer } from "node:buffer";
import { readFile, writeFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";
import { createDocument, createTextDraw, readDocument } from "@satd/model";

import { addTextDraw, readSteps, readTextDraws } from "./helpers/document.helper.ts";
import { buildPng } from "./helpers/game.helper.ts";
import { nameNextFile, onTab, openEditor, openRecent, pickFromMenu, readPrivateFile, renameDocument, saveStatus, tab, toast, waitUntilSaved, withoutFilePickers, withPrivateFiles, writePrivateFile } from "./helpers/project.helper.ts";
import { readCamera } from "./helpers/stores.helper.ts";



/**
 * @description
 * Tell the window of files dragged over it or dropped on it, the way a browser does
 *
 * @param page - The page the editor is on
 * @param type - What the drag does: it enters, moves on, leaves or is dropped
 * @param files - What each file is called and what it holds, by which the browser tells what it is
 * @returns A promise that settles once the window was told
 */
async function drag(page: Page, type: "dragenter" | "dragleave" | "dragover" | "drop", ...files: ReadonlyArray<readonly [name: string, content: string | Buffer]>): Promise<void> {
  const given = files.map(([name, content]) => [name, Buffer.from(content).toString("base64")]);

  await page.evaluate(`(() => {
    const transfer = new DataTransfer();

    for (const [name, content] of ${JSON.stringify(given)}) {
      const type = name.endsWith(".png") ? "image/png" : name.endsWith(".json") ? "application/json" : "";

      transfer.items.add(new File([Uint8Array.from(atob(content), character => character.charCodeAt(0))], name, { type }));
    }

    window.dispatchEvent(new DragEvent(${JSON.stringify(type)}, { bubbles: true, cancelable: true, dataTransfer: transfer }));
  })()`);
}

/**
 * @description
 * Write the text of a project file with TextDraws in it
 *
 * @param name - What the project is called
 * @param count - How many TextDraws it has
 * @returns The text
 */
function projectText(name: string, count: number): string {
  const textdraws = Array.from({ length: count }, (_, index) => createTextDraw({ id: `${name}${index}`, name: `${name}${index}` }));

  return JSON.stringify({ version: 1, document: createDocument({ name, textdraws }), editor: {} });
}

/**
 * @description
 * Save the project to a file from its shortcut, where the browser downloads it, and keep the file
 *
 * @param page - The page the editor is on
 * @param path - Where to keep the downloaded file
 * @returns What the browser called the file
 */
async function saveTo(page: Page, path: string): Promise<string> {
  const [download] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("ControlOrMeta+s")]);

  await download.saveAs(path);

  return download.suggestedFilename();
}

/**
 * @description
 * Open a file from the File menu, where the browser asks for it through a file input
 *
 * @param page - The page the editor is on
 * @param path - The file to open
 * @returns A promise that settles once the file was handed to the editor
 */
async function openFrom(page: Page, path: string): Promise<void> {
  await page.getByRole("button", { name: "File", exact: true }).click();

  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByRole("menuitem", { name: /^Open file/ }).click()]);

  await chooser.setFiles(path);
}

test.describe("the file of a project", () => {
  test.beforeEach(async ({ page }) => {
    await withoutFilePickers(page);
    await openEditor(page);
  });

  test("is saved as a download named after the project, and opened back as it was", async ({ page }, testInfo) => {
    const path = testInfo.outputPath("speedometer.satd.json");

    await addTextDraw(page, "Text");
    await addTextDraw(page, "Sprite");
    await renameDocument(page, "Speedometer");

    const textdraws = await readTextDraws(page);

    expect(await saveTo(page, path)).toBe("Speedometer.satd.json");
    await expect(toast(page, "Saved to Speedometer.satd.json")).toBeVisible();
    await expect(saveStatus(page)).toHaveText("Saved to Speedometer.satd.json");

    const saved = JSON.parse(await readFile(path, "utf8")) as { version: number; document: { name: string; textdraws: Array<{ letterSize: unknown }> }; editor: { screen: unknown } };

    expect(saved.version).toBe(1);
    expect(saved.document.name).toBe("Speedometer");
    // A number is written the way a person would write it, and is read back as the one the game holds.
    expect(readDocument(saved.document)[1]?.textdraws).toEqual(textdraws);
    expect(saved.document.textdraws[0]?.letterSize).toEqual({ x: 0.48, y: 1.12 });
    expect(saved.editor.screen).toEqual({ width: 1920, height: 1080 });

    await pickFromMenu(page, /^New project/);
    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
    await openFrom(page, path);

    await expect(onTab(page)).toHaveText("Speedometer");
    await expect(page.getByRole("status")).toHaveText("2 TextDraws, 1 selected");
    await expect(saveStatus(page)).toHaveText("Saved to speedometer.satd.json");
    expect(await readTextDraws(page)).toEqual(textdraws);

    // The file is of the project it was saved from, which it went back to: there is no second one, and the two stay tied.
    await page.reload();
    await expect(onTab(page)).toHaveText("Speedometer");
    await expect(saveStatus(page)).toHaveText("Saved to speedometer.satd.json");
    await page.getByRole("button", { name: "File", exact: true }).click();
    await page.getByRole("menuitem", { name: "Open recent" }).click();
    await expect(page.getByRole("menuitem", { name: "No other project" })).toBeVisible();
  });

  test("has what is still being typed in a field, from its shortcut and from the command menu, which leaves the field to be typed on in", async ({ page }, testInfo) => {
    const path = testInfo.outputPath("typed.satd.json");
    const name = page.getByRole("textbox", { name: "Name", exact: true });
    const across = page.getByRole("spinbutton", { name: "Position X" });

    await addTextDraw(page);
    await name.fill("Spee");
    await saveTo(page, path);

    expect(await readFile(path, "utf8")).toContain("\"Spee\"");
    await expect(name).toBeFocused();

    await page.keyboard.type("do");
    await expect(name).toHaveValue("Speedo");
    await across.fill("12");
    await page.keyboard.press("ControlOrMeta+k");
    await page.keyboard.type("save file");

    const [download] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("Enter")]);

    await download.saveAs(path);

    const saved = JSON.parse(await readFile(path, "utf8")) as { document: { textdraws: Array<{ name: string; position: { x: number } }> } };

    expect(saved.document.textdraws).toMatchObject([{ name: "Speedo", position: { x: 12 } }]);
    await expect(across).toBeFocused();
  });

  test("is said to be behind once the project changes, and no longer once it is saved again", async ({ page }, testInfo) => {
    await addTextDraw(page);
    await saveTo(page, testInfo.outputPath("first.satd.json"));
    await expect(saveStatus(page)).toHaveText("Saved to Untitled.satd.json");

    // Hiding a TextDraw is a change the file does not have, and showing it again takes the change back.
    await page.keyboard.press("ControlOrMeta+Shift+h");
    await expect(saveStatus(page)).toHaveText("Untitled.satd.json has unsaved changes");
    await page.keyboard.press("ControlOrMeta+Shift+h");
    await expect(saveStatus(page)).toHaveText("Saved to Untitled.satd.json");

    await addTextDraw(page, "Box");
    await expect(saveStatus(page)).toHaveText("Untitled.satd.json has unsaved changes");

    // What that means for the work is said to whoever points at it.
    await saveStatus(page).hover();
    await expect(page.getByText(/The file is as it was last saved: save to write the changes to it\. Click to save a file\.$/)).toBeVisible();

    // Looking at the project from elsewhere changes nothing of its file.
    await page.keyboard.press("ControlOrMeta+z");
    await page.mouse.move(640, 400);
    await page.mouse.wheel(60, 40);
    await expect(saveStatus(page)).toHaveText("Saved to Untitled.satd.json");

    await page.keyboard.press("ControlOrMeta+Shift+z");

    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Untitled.satd.json has unsaved changes" }).click()]);

    expect(download.suggestedFilename()).toBe("Untitled.satd.json");
    await expect(saveStatus(page)).toHaveText("Saved to Untitled.satd.json");
  });

  test("is saved under the name of the project when it is saved as a new file", async ({ page }, testInfo) => {
    await addTextDraw(page);
    await saveTo(page, testInfo.outputPath("first.satd.json"));
    await renameDocument(page, "Scoreboard");

    const [download] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("ControlOrMeta+Shift+s")]);

    expect(download.suggestedFilename()).toBe("Scoreboard.satd.json");
    await expect(saveStatus(page)).toHaveText("Saved to Scoreboard.satd.json");
  });

  test("is refused with what is wrong with it when it is not a project, and nothing changes", async ({ page }, testInfo) => {
    const broken = testInfo.outputPath("broken.satd.json");
    const cut = testInfo.outputPath("cut.satd.json");

    await writeFile(broken, JSON.stringify({ version: 1, document: { version: 1, name: "Broken", textdraws: [{ id: "a", name: 7 }] }, editor: {} }));
    await writeFile(cut, "{\"version\":1,\"document\":{\"version\":1,\"na");
    await addTextDraw(page);
    await addTextDraw(page, "Box");
    await renameDocument(page, "Speedometer");
    await waitUntilSaved(page);

    const before = { textdraws: await readTextDraws(page), steps: await readSteps(page), id: await page.evaluate("window.__SATD__.project.getState().id") };

    await openFrom(page, broken);

    await expect(toast(page, /^broken\.satd\.json was not opened\. A part of it is not as SATD writes it \(textdraws\[0\]\.name: expected a string, and \d+ more\)\.$/)).toBeVisible();
    await expect(page.getByRole("alert")).toContainText("broken.satd.json was not opened.");

    await openFrom(page, cut);

    await expect(toast(page, "cut.satd.json was not opened. There is no SATD project in it, or a part of it is missing.")).toBeVisible();

    await expect(onTab(page)).toHaveText("Speedometer");
    await expect(saveStatus(page)).toHaveText("Saved");
    expect(await readTextDraws(page)).toEqual(before.textdraws);
    expect(await readSteps(page)).toBe(before.steps);
    expect(await page.evaluate("window.__SATD__.project.getState().id")).toBe(before.id);
    expect(await page.evaluate("window.__SATD__.project.getState().projects.length")).toBe(1);

    // A toast that says something went wrong stays until it is dismissed.
    await toast(page, /^cut\.satd\.json/).getByLabel("Dismiss").click();
    await expect(toast(page, /^cut\.satd\.json/)).toBeHidden();
    await expect(toast(page, /^broken\.satd\.json/)).toBeVisible();
  });

  test("is shown whole when the camera it says is farther than a camera gets, and the editor goes on", async ({ page }, testInfo) => {
    const far = testInfo.outputPath("far.satd.json");
    const fitted = await readCamera(page);

    await writeFile(far, JSON.stringify({
      version: 1,
      document: { version: 1, name: "Far", textdraws: [] },
      editor: { hidden: [], locked: [], screen: null, camera: { x: 1e300, y: -1e300, zoom: 1 } },
    }));
    await openFrom(page, far);

    await expect(onTab(page)).toHaveText("Far");
    expect(await readCamera(page)).toEqual(fitted);

    // Rulers that count from that far never finished a frame, and nothing answered from then on.
    await addTextDraw(page);
    await expect(page.getByRole("status")).toHaveText("1 TextDraw, 1 selected");
  });

  test("is opened when it is dropped on the window, which says so while it is dragged", async ({ page }) => {
    const text = JSON.stringify({
      version: 1,
      document: { version: 1, name: "Dropped", textdraws: [] },
      editor: { hidden: [], locked: [], screen: { width: 1280, height: 720 }, camera: null },
    });

    await addTextDraw(page);
    await drag(page, "dragenter", ["dropped.satd.json", text]);
    await expect(page.locator("[data-slot=drop-overlay]")).toContainText("Drop project files, prefabs, a script, a picture or your game folder");

    await drag(page, "dragleave", ["dropped.satd.json", text]);
    await expect(page.locator("[data-slot=drop-overlay]")).toHaveCount(0);

    await drag(page, "dragenter", ["dropped.satd.json", text]);
    await drag(page, "drop", ["dropped.satd.json", text]);

    await expect(page.locator("[data-slot=drop-overlay]")).toHaveCount(0);
    await expect(onTab(page)).toHaveText("Dropped");
    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
    await expect(page.getByRole("button", { name: /^Target screen/ })).toContainText("1280 × 720");
    await expect(saveStatus(page)).toHaveText("Saved to dropped.satd.json");
  });

  test("is opened with several others at once, each on a tab of its own with the first on, and that is said", async ({ page }, testInfo) => {
    const paths = await Promise.all((["Hud", "Menu", "Radar"] as const).map(async (name, index) => {
      const path = testInfo.outputPath(`${name}.satd.json`);

      await writeFile(path, projectText(name, index + 1));

      return path;
    }));

    await page.getByRole("button", { name: "File", exact: true }).click();

    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByRole("menuitem", { name: /^Open file/ }).click()]);

    expect(chooser.isMultiple()).toBe(true);
    await chooser.setFiles(paths);

    await expect(onTab(page)).toHaveText("Hud");
    await expect(page.locator("[data-slot=tab-name]")).toHaveText(["Hud", "Menu", "Radar"]);

    // One that is open already is gone to, and has no second tab.
    await tab(page, "Radar").click();
    await expect(page.getByRole("status")).toHaveText("3 TextDraws");
    await openRecent(page, "Hud");
    await tab(page, "Radar").click();
    await expect(page.locator("[data-tab]")).toHaveCount(3);
    await expect(saveStatus(page)).toHaveText("Saved to Radar.satd.json");
  });

  test("can be dropped with a script, a picture and a file that is nothing, and each is taken for what it is", async ({ page }) => {
    await drag(page, "drop", ["server.png", buildPng(4, 4, () => [255, 0, 0, 255])], ["hud.pwn", "new Text:hud;\nhud = TextDrawCreate(1.0, 2.0, \"hi\");"], ["notes.md", "# Notes"], ["Hud.satd.json", projectText("Hud", 2)]);

    await expect(page.getByRole("dialog", { name: "Import from Pawn" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(onTab(page)).toHaveText("Hud");
    await expect(page.locator("[data-slot=background-picture]")).toHaveText("server.png");
    await expect(toast(page, "notes.md was not opened.")).toBeVisible();

    await toast(page, "server.png lies behind the TextDraws now").getByRole("button", { name: "Undo" }).click();
    await expect(page.locator("[data-slot=background-picture]")).toHaveCount(0);
  });

  test("is asked about before a project whose file is behind is closed, and not as another is opened beside it", async ({ page }, testInfo) => {
    await addTextDraw(page);
    await saveTo(page, testInfo.outputPath("first.satd.json"));
    await addTextDraw(page, "Box");

    const question = page.getByRole("alertdialog", { name: "Save the changes to Untitled.satd.json?" });

    await pickFromMenu(page, /^New project/);
    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
    await expect(page.getByRole("tab", { name: "Untitled, its file is behind" })).toBeVisible();

    // The question is about the tab that is closed, whichever is on.
    await tab(page, "Untitled").click({ button: "middle" });
    await expect(question.getByRole("button")).toHaveText(["Cancel", "Don't save", "Save"]);

    await question.getByRole("button", { name: "Cancel" }).click();
    await expect(question).toBeHidden();
    await expect(page.locator("[data-tab]")).toHaveCount(2);

    // Saving first writes the file, and then closes.
    await tab(page, "Untitled").click();
    await expect(page.getByRole("status")).toHaveText(/^2 TextDraws/);
    await pickFromMenu(page, /^Close project/);

    const [download] = await Promise.all([page.waitForEvent("download"), question.getByRole("button", { name: "Save", exact: true }).click()]);

    expect(download.suggestedFilename()).toBe("Untitled.satd.json");
    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
    await expect(page.locator("[data-tab]")).toHaveCount(1);
    await expect(saveStatus(page)).toHaveText("Saved");
  });

  test("is left as it was when the answer is not to save, with the project still in the browser", async ({ page }, testInfo) => {
    await addTextDraw(page);
    await renameDocument(page, "Speedometer");
    await saveTo(page, testInfo.outputPath("first.satd.json"));
    await addTextDraw(page, "Box");

    await pickFromMenu(page, /^Close project/);
    await page.getByRole("alertdialog").getByRole("button", { name: "Don't save" }).click();

    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
    await page.getByRole("button", { name: "File", exact: true }).click();
    await page.getByRole("menuitem", { name: "Open recent" }).click();
    await expect(page.getByRole("menuitem", { name: /^Speedometer\s*2 TextDraws/ })).toBeVisible();
  });

  test("holds the window when it is closed over a file that is behind", async ({ page }, testInfo) => {
    await addTextDraw(page);
    await saveTo(page, testInfo.outputPath("first.satd.json"));
    await addTextDraw(page, "Box");
    await expect(saveStatus(page)).toHaveText("Untitled.satd.json has unsaved changes");
    await expect.poll(async () => page.evaluate("window.__SATD__.project.getState().status")).toBe("saved");

    const asked = page.waitForEvent("dialog");

    await page.close({ runBeforeUnload: true });

    const dialog = await asked;

    expect(dialog.type()).toBe("beforeunload");
    await dialog.dismiss();
    await expect(page.getByRole("status")).toHaveText(/^2 TextDraws/);
  });
});

test.describe("a browser that writes back to files", () => {
  test("asks where to save once, and writes to the same file from then on", async ({ page }) => {
    // What stands in for the two pickers: it hands over one file, and remembers how often it was asked and what was written.
    await page.addInitScript(`
      window.__files__ = { asked: 0, written: [] };

      const handle = {
        kind: "file",
        name: "picked.satd.json",
        createWritable: async () => {
          let text = "";

          return { write: async (data) => { text += data; }, close: async () => { window.__files__.written.push(text); } };
        },
        getFile: async () => new File([window.__files__.written.at(-1) ?? ""], "picked.satd.json"),
      };

      window.showSaveFilePicker = async () => { window.__files__.asked++; return handle; };
      window.showOpenFilePicker = async () => [handle];
    `);
    await openEditor(page);
    await addTextDraw(page);
    await page.keyboard.press("ControlOrMeta+s");

    await expect(saveStatus(page)).toHaveText("Saved to picked.satd.json");
    expect(await page.evaluate("window.__files__.asked")).toBe(1);

    await addTextDraw(page, "Box");
    await expect(saveStatus(page)).toHaveText("picked.satd.json has unsaved changes");
    await page.keyboard.press("ControlOrMeta+s");

    await expect(saveStatus(page)).toHaveText("Saved to picked.satd.json");
    expect(await page.evaluate("window.__files__.asked")).toBe(1);
    expect(await page.evaluate("window.__files__.written.map(text => JSON.parse(text).document.textdraws.length)")).toEqual([1, 2]);

    // Saving as a new file asks again, whatever file the project is tied to.
    await page.keyboard.press("ControlOrMeta+Shift+s");
    await expect.poll(async () => page.evaluate("window.__files__.asked")).toBe(2);

    // And a file opened with the picker is written back to without asking.
    await page.keyboard.press("ControlOrMeta+o");
    await expect(toast(page, "Untitled is open already, just as picked.satd.json has it")).toBeVisible();
    await addTextDraw(page, "Sprite");
    await page.keyboard.press("ControlOrMeta+s");

    await expect.poll(async () => page.evaluate("window.__files__.written.length")).toBe(4);
    expect(await page.evaluate("window.__files__.asked")).toBe(2);
  });

  test("has a file be of the project that was saved to it last, also once the tab of the one before is opened again", async ({ page }) => {
    await withPrivateFiles(page);
    await openEditor(page);
    await addTextDraw(page);
    await renameDocument(page, "Hud");
    await nameNextFile(page, "shared.satd.json");
    await page.keyboard.press("ControlOrMeta+s");
    await expect(saveStatus(page)).toHaveText("Saved to shared.satd.json");

    await pickFromMenu(page, /^New project/);
    await addTextDraw(page, "Box");
    await renameDocument(page, "Menu");
    await tab(page, "Hud").click({ button: "middle" });
    await expect(page.locator("[data-tab]")).toHaveCount(1);
    await page.keyboard.press("ControlOrMeta+s");
    await expect(saveStatus(page)).toHaveText("Saved to shared.satd.json");

    await page.keyboard.press("Alt+Shift+z");
    await expect(onTab(page)).toHaveText("Hud");
    await expect(saveStatus(page)).toHaveText("Saved");
  });
});

test.describe("a file of a project the browser has", () => {
  test.beforeEach(async ({ page }) => {
    await withPrivateFiles(page);
    await openEditor(page);
    await addTextDraw(page, "Text");
    await addTextDraw(page, "Box");
    await renameDocument(page, "Speedometer");
    await page.keyboard.press("ControlOrMeta+s");
    await expect(saveStatus(page)).toHaveText("Saved to Speedometer.satd.json");
    await nameNextFile(page, "Speedometer.satd.json");
  });

  test("goes back to that project, on a later visit too, and never makes a second one", async ({ page }) => {
    await page.keyboard.press("ControlOrMeta+o");
    await expect(toast(page, "Speedometer is open already, just as Speedometer.satd.json has it")).toBeVisible();

    await pickFromMenu(page, /^New project/);
    await addTextDraw(page, "Sprite");
    await waitUntilSaved(page);
    await page.reload();
    await expect(page.getByRole("status")).toHaveText("1 TextDraw");
    await nameNextFile(page, "Speedometer.satd.json");
    await page.keyboard.press("ControlOrMeta+o");

    await expect(onTab(page)).toHaveText("Speedometer");
    await expect(page.getByRole("status")).toHaveText("2 TextDraws");
    await expect(saveStatus(page)).toHaveText("Saved to Speedometer.satd.json");
    expect(await page.evaluate("window.__SATD__.project.getState().projects.length")).toBe(2);
  });

  test("asks which goes on when the two are not the same, and changes neither before it is told", async ({ page }) => {
    const saved = await readPrivateFile(page, "Speedometer.satd.json");

    await addTextDraw(page, "Sprite");
    await page.keyboard.press("ControlOrMeta+o");

    const question = page.getByRole("alertdialog", { name: "Which Speedometer do you want to go on with?" });

    await expect(question).toContainText("The project was changed in this browser after Speedometer.satd.json was last saved. 1 TextDraw is only in this browser.");
    await expect(question.getByRole("region", { name: /^In this browser/ })).toContainText("3 TextDraws");
    await expect(question.getByRole("region", { name: "In the file" })).toContainText("2 TextDraws");
    await expect(question.getByRole("button", { name: "Cancel" })).toBeFocused();

    await question.getByRole("button", { name: "Cancel" }).click();
    await expect(question).toBeHidden();
    await expect(page.getByRole("status")).toHaveText(/^3 TextDraws/);

    await page.keyboard.press("ControlOrMeta+o");
    await question.getByRole("button", { name: "Use the file's" }).click();
    await expect(page.getByRole("status")).toHaveText("2 TextDraws");
    await expect(saveStatus(page)).toHaveText("Saved to Speedometer.satd.json");

    await toast(page, "Speedometer is now as Speedometer.satd.json has it").getByRole("button", { name: "Undo" }).click();
    await expect(page.getByRole("status")).toHaveText("3 TextDraws");
    await expect(saveStatus(page)).toHaveText("Speedometer.satd.json has unsaved changes");

    await page.keyboard.press("ControlOrMeta+o");
    await question.getByRole("button", { name: "Use this browser's" }).click();
    await expect(page.getByRole("status")).toHaveText("3 TextDraws");
    expect(await readPrivateFile(page, "Speedometer.satd.json")).toBe(saved);
    expect(await page.evaluate("window.__SATD__.project.getState().projects.length")).toBe(1);
  });

  test("asks within the window, whatever the project is called", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 700 });

    for (const length of [200, 5000]) {
      await renameDocument(page, "w".repeat(length));
      await page.keyboard.press("ControlOrMeta+o");

      const question = page.getByRole("alertdialog", { name: /^Which w+ do you want to go on with\?$/ });

      for (const name of ["Use this browser's", "Use the file's", "Open the file as another project", "Cancel"]) {
        await question.getByRole("button", { name }).scrollIntoViewIfNeeded();
        await expect(question.getByRole("button", { name })).toBeInViewport({ ratio: 1 });
      }

      await page.keyboard.press("Escape");
      await expect(question).toBeHidden();
    }
  });

  test("is not written over by the undo of its deletion, once it was opened again from the file and changed", async ({ page }) => {
    await pickFromMenu(page, /^Delete/);
    await page.getByRole("alertdialog", { name: "Delete Speedometer?" }).getByRole("button", { name: "Delete" }).click();
    await expect(onTab(page)).toHaveText("Untitled");
    await page.keyboard.press("ControlOrMeta+o");
    await expect(onTab(page)).toHaveText("Speedometer");
    await addTextDraw(page, "Sprite");
    await toast(page, "Deleted Speedometer").getByRole("button", { name: "Undo" }).click();

    await expect(toast(page, "What you brought back is a project of its own, Speedometer (recovered).")).toBeVisible();
    await expect(page.getByRole("status")).toHaveText(/^3 TextDraws/);
    expect(await page.evaluate("window.__SATD__.project.getState().projects.map(project => project.name + project.count).sort()")).toEqual(["Speedometer (recovered)2", "Speedometer3"]);
  });

  test("can be opened as another project when both are wanted", async ({ page }) => {
    await addTextDraw(page, "Sprite");
    await page.keyboard.press("ControlOrMeta+o");
    await page.getByRole("alertdialog").getByRole("button", { name: "Open the file as another project" }).click();

    await expect(page.getByRole("status")).toHaveText("2 TextDraws");
    await expect(saveStatus(page)).toHaveText("Saved to Speedometer.satd.json");

    await openRecent(page, "Speedometer");
    await expect(page.getByRole("status")).toHaveText("3 TextDraws, 1 selected");
    await expect(saveStatus(page)).toHaveText("Saved");
  });

  test("is not written over once something else has changed it, unless the user says so", async ({ page }) => {
    const theirs = `${await readPrivateFile(page, "Speedometer.satd.json")}\n`;

    await writePrivateFile(page, "Speedometer.satd.json", theirs);
    await addTextDraw(page, "Sprite");
    await page.keyboard.press("ControlOrMeta+s");

    const question = page.getByRole("alertdialog", { name: "Save over Speedometer.satd.json?" });

    await question.getByRole("button", { name: "Cancel" }).click();
    await expect(question).toBeHidden();
    expect(await readPrivateFile(page, "Speedometer.satd.json")).toBe(theirs);

    await page.keyboard.press("ControlOrMeta+s");
    await question.getByRole("button", { name: "Save over it" }).click();

    await expect(saveStatus(page)).toHaveText("Saved to Speedometer.satd.json");
    expect((JSON.parse(await readPrivateFile(page, "Speedometer.satd.json")) as { document: { textdraws: Array<unknown> } }).document.textdraws).toHaveLength(3);
  });
});
