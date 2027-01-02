import { expect, test } from "@playwright/test";
import { EFont } from "@satd/model";

import { codeField, openText, TEXT_FIELD } from "./helpers/code.helper.ts";
import { canvasToWindow, property, readSelection, readSteps, readTextDraws, setTextDraws } from "./helpers/document.helper.ts";
import { command } from "./helpers/menu.helper.ts";
import { onTab, toast } from "./helpers/project.helper.ts";
import { beginEmpty, beginProject } from "./helpers/start.helper.ts";
import { clickCanvas, readPlaces } from "./helpers/tool.helper.ts";



/**
 * @description
 * A sprite 40 units wide and as high, at a place of the canvas
 *
 * @param name - Its name
 * @param x - Its position across the canvas, in canvas units
 * @param y - Its position down the canvas, in canvas units
 * @returns What tells it from a new TextDraw
 */
function sprite(name: string, x: number, y: number): Parameters<typeof setTextDraws>[1][number] {
  return { name, text: "hud:radardisc", font: EFont.SPRITE, position: { x, y }, textSize: { x: 40, y: 40 } };
}

test.describe("the clipboard", () => {
  test.beforeEach(async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/");
    await expect(page.getByRole("status")).toBeVisible();
    await setTextDraws(page, [sprite("A", 100, 100), sprite("B", 200, 150)]);
  });

  test("copies and pastes with the shortcuts: at the pointer over the canvas, and beside the original off it", async ({ page }) => {
    await clickCanvas(page, { x: 120, y: 120 });
    await page.keyboard.press("ControlOrMeta+c");
    await page.mouse.move(8, 8);
    await page.keyboard.press("ControlOrMeta+v");

    await expect(page.getByRole("status")).toHaveText("3 TextDraws, 1 selected");
    expect(await readPlaces(page)).toEqual(["A 100 100", "B 200 150", "A2 108 108"]);
    expect(await readSelection(page)).toEqual(["A2"]);

    const { x, y } = await canvasToWindow(page, { x: 420, y: 320 });

    await page.mouse.move(x, y);
    await page.keyboard.press("ControlOrMeta+v");

    await expect(page.getByRole("status")).toHaveText("4 TextDraws, 1 selected");
    // The pointer of Firefox stands on whole pixels, which can be the next unit.
    expect((await readPlaces(page)).at(-1)).toMatch(/^A3 40[01] 30[01]$/);
  });

  test("cuts as one step, and pastes with the names and the order there were", async ({ page }) => {
    await page.keyboard.press("ControlOrMeta+a");

    const steps = await readSteps(page);

    await page.mouse.move(8, 8);
    await page.keyboard.press("ControlOrMeta+x");

    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
    expect(await readSteps(page)).toBe(steps + 1);

    await page.keyboard.press("ControlOrMeta+v");

    await expect(page.getByRole("status")).toHaveText("2 TextDraws, 2 selected");
    expect(await readPlaces(page)).toEqual(["A 100 100", "B 200 150"]);
  });

  test("carries TextDraws from one tab to another, with everything they are", async ({ page, context }) => {
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("ControlOrMeta+c");

    const before = await readTextDraws(page);
    const other = await context.newPage();

    // The first tab goes on with its project, so the other one starts its own.
    await other.goto("/");
    await other.getByRole("alertdialog").getByRole("button", { name: "New project" }).click();
    await beginEmpty(other);
    await expect(other.getByRole("alertdialog")).toHaveCount(0);
    await setTextDraws(other, [sprite("C", 10, 10)]);
    await other.bringToFront();
    await other.mouse.move(8, 8);
    await other.keyboard.press("ControlOrMeta+v");

    await expect(other.getByRole("status")).toHaveText("3 TextDraws, 2 selected");

    const pasted = (await readTextDraws(other)).slice(1);

    expect(pasted.map(textdraw => ({ ...textdraw, id: "" }))).toEqual(before.map(textdraw => ({ ...textdraw, id: "" })));
  });

  test("holds a project, which a text editor shows as one", async ({ page }) => {
    await clickCanvas(page, { x: 220, y: 170 });
    await page.keyboard.press("ControlOrMeta+c");
    await expect.poll(async () => page.evaluate<string>("navigator.clipboard.readText()")).toContain("\"B\"");

    const text = await page.evaluate<string>("navigator.clipboard.readText()");

    expect(JSON.parse(text)).toMatchObject({ document: { textdraws: [{ name: "B" }] } });
  });

  test("pastes from the menu of the canvas where it was opened", async ({ page }) => {
    await clickCanvas(page, { x: 120, y: 120 });
    await page.keyboard.press("ControlOrMeta+c");

    const { x, y } = await canvasToWindow(page, { x: 420, y: 320 });

    await page.mouse.click(x, y, { button: "right" });
    await page.getByRole("menuitem", { name: /^Paste/ }).click();

    await expect(page.getByRole("status")).toHaveText("3 TextDraws, 1 selected");

    // The window hears of the click in whole pixels, each of which is a little more than a unit of the canvas here.
    const [name, left, top] = (await readPlaces(page)).at(-1)!.split(" ");

    expect(name).toBe("A2");
    expect(Math.abs(Number(left) - 400)).toBeLessThanOrEqual(1);
    expect(Math.abs(Number(top) - 300)).toBeLessThanOrEqual(1);
  });

  test("pastes on the canvas alone when something of the text of the document was selected before", async ({ page }) => {
    await openText(page);
    await codeField(page, TEXT_FIELD).click();
    await page.keyboard.press("ControlOrMeta+a");
    await clickCanvas(page, { x: 120, y: 120 });
    await page.keyboard.press("ControlOrMeta+c");
    await page.mouse.move(8, 8);
    await page.keyboard.press("ControlOrMeta+v");

    await expect(page.getByRole("status").filter({ hasText: "TextDraws" })).toHaveText("3 TextDraws, 1 selected");
    await expect(page.getByRole("region", { name: "Problems" }).getByRole("status")).toHaveText("No problems");
    expect(await readPlaces(page)).toEqual(["A 100 100", "B 200 150", "A2 108 108"]);
  });

  test("calls an empty project nobody named what the answer of a chat is called that is pasted on its canvas, until that is undone", async ({ page }) => {
    await beginProject(page);
    await expect(onTab(page)).toHaveText("Untitled 2");
    await page.evaluate(`navigator.clipboard.writeText(${JSON.stringify("Here is your bank:\n\n```text\n@name \"Bank\";\n\ntitle { text: \"Bank\"; position: 320 100; }\n```\n")})`);
    await page.keyboard.press("ControlOrMeta+v");

    await expect(onTab(page)).toHaveText("Bank");
    expect(await readPlaces(page)).toEqual(["title 320 100"]);

    await page.keyboard.press("ControlOrMeta+z");
    await expect(onTab(page)).toHaveText("Untitled 2");
    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
  });

  test("pastes the text of a document on the canvas of another project, where it was written", async ({ page }) => {
    const before = await readPlaces(page);

    await command(page, "copy as text", /^Copy as text/);
    await expect(toast(page, /^Copied/)).toBeVisible();

    await beginProject(page);
    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
    await page.keyboard.press("ControlOrMeta+v");

    await expect.poll(async () => readPlaces(page)).toEqual(before);
    await page.keyboard.press("ControlOrMeta+z");
    await expect(page.getByRole("status")).toHaveText("0 TextDraws");

    // A style sheet has names with braces after them too, and is no screen.
    await page.evaluate("navigator.clipboard.writeText('main { display: flex; font: 12px serif; margin: 0; }')");
    await page.keyboard.press("ControlOrMeta+v");
    await expect(toast(page, "There are no TextDraws on the clipboard.")).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("0 TextDraws");
  });

  test("leaves the fields their own copy and paste, and says when it holds no TextDraw", async ({ page }) => {
    await clickCanvas(page, { x: 120, y: 120 });
    await property(page, "Picture, texture").click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("ControlOrMeta+c");
    await page.keyboard.press("End");
    await page.keyboard.press("ControlOrMeta+v");

    await expect(property(page, "Picture, texture")).toHaveValue("hud:radardischud:radardisc");
    await expect(page.getByRole("status")).toHaveText("2 TextDraws, 1 selected");

    await page.keyboard.press("Escape");
    await page.keyboard.press("ControlOrMeta+v");

    await expect(toast(page, /no TextDraws on the clipboard/)).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("2 TextDraws, 1 selected");
  });
});
