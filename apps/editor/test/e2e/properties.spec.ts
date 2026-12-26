import type { Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { addTextDraw, layer, property, readSteps, readTextDraws, scrubHandle, setTextDraws } from "./helpers/document.helper.ts";
import { closeSettings, openSettings } from "./helpers/project.helper.ts";



/**
 * @description
 * Drag the label of a number of the properties panel sideways, with the mouse, and hold it there
 *
 * @param page - The page the editor is on
 * @param name - What the field of the number is called
 * @param distance - How far to drag to the right, in CSS pixels, which is below zero to the left
 * @returns A promise that settles once the mouse has moved, with its button still down
 */
async function scrub(page: Page, name: string, distance: number): Promise<void> {
  const box = (await (await scrubHandle(page, name)).boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + distance, y, { steps: 8 });
}

test.describe("the properties", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("status")).toBeVisible();
  });

  test("are the settings of the document and of the screen while nothing is selected", async ({ page }) => {
    const panel = page.getByRole("complementary", { name: "Properties" });

    await expect(panel.getByRole("region", { name: "Document" })).toBeVisible();
    await expect(panel.getByRole("region", { name: "Screen" })).toBeVisible();
    await expect(panel.getByRole("spinbutton", { name: "Width", exact: true })).toHaveValue("1920");

    await panel.getByRole("textbox", { name: "Name", exact: true }).fill("Speedometer");
    await page.keyboard.press("Enter");

    await expect(page.getByRole("button", { name: "Document Speedometer" })).toBeVisible();

    // The keys are the canvas's again: that of a tool takes it up, and is not typed over the name.
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    await page.keyboard.press("t");
    await expect(page.locator("[data-slot=tool-status]")).toBeVisible();
    await expect(panel.getByRole("textbox", { name: "Name", exact: true })).toHaveValue("Speedometer");
  });

  test("keep the focus when what is selected is deleted from the panel, so that the keyboard goes on from there", async ({ page }) => {
    await addTextDraw(page, "Text");

    const panel = page.getByRole("complementary", { name: "Properties" });

    await panel.getByRole("button", { name: "Duplicate" }).focus();
    await page.keyboard.press("Tab");
    await expect(panel.getByRole("button", { name: "Delete" })).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(panel.getByRole("region", { name: "Document" })).toBeVisible();

    await page.keyboard.press("Tab");

    await expect(panel.getByRole("textbox", { name: "Name", exact: true })).toBeFocused();
  });

  test("are the values of the selected TextDraw, and the settings again once nothing is selected", async ({ page }) => {
    await addTextDraw(page, "Sprite");

    const [sprite] = await readTextDraws(page);

    await expect(property(page, "Name")).toHaveValue("TextDraw1");
    await expect(property(page, "Position X")).toHaveValue(String(sprite!.position.x));
    await expect(property(page, "Width, text size X")).toHaveValue("64");
    await expect(property(page, "Color")).toHaveValue("0xFFFFFFFF");

    await page.keyboard.press("Escape");

    await expect(page.getByRole("complementary", { name: "Properties" }).getByRole("region", { name: "Document" })).toBeVisible();
  });

  test("take a number that is typed, as one step that undo takes back", async ({ page }) => {
    await addTextDraw(page, "Text");

    const before = (await readTextDraws(page))[0]!.position.x;

    await property(page, "Position X").fill("101.25");
    await page.keyboard.press("Enter");

    expect((await readTextDraws(page))[0]!.position.x).toBe(101.25);
    expect(await readSteps(page)).toBe(2);
    await expect(property(page, "Position X")).toHaveValue("101.25");

    await page.getByRole("button", { name: "Undo" }).click();

    expect((await readTextDraws(page))[0]!.position.x).toBe(before);
    await expect(property(page, "Position X")).toHaveValue(String(before));
  });

  test("undo and redo a number from its own field, once what was typed is set", async ({ page }) => {
    await addTextDraw(page, "Text");

    const before = (await readTextDraws(page))[0]!.position.x;

    await property(page, "Position X").fill("55");
    await page.keyboard.press("Enter");
    await page.keyboard.press("ControlOrMeta+z");

    expect((await readTextDraws(page))[0]!.position.x).toBe(before);
    expect(await readSteps(page)).toBe(1);
    await expect(property(page, "Position X")).toHaveValue(String(before));
    await expect(property(page, "Position X")).toBeFocused();

    await page.keyboard.press("ControlOrMeta+Shift+z");

    expect((await readTextDraws(page))[0]!.position.x).toBe(55);
    await expect(property(page, "Position X")).toHaveValue("55");
  });

  test("undo what is being typed in a field first, and the document only after it", async ({ page }) => {
    await addTextDraw(page, "Text");
    await property(page, "Color").fill("0xFF0000FF");
    await page.keyboard.press("Enter");
    await property(page, "Color").focus();
    // In one go: what is typed with pauses, as on a slow machine, the browser takes back in several steps.
    await page.keyboard.insertText("#00FF00");
    await page.keyboard.press("ControlOrMeta+z");

    await expect(property(page, "Color")).toHaveValue("0xFF0000FF");
    expect((await readTextDraws(page))[0]!.color).toBe(0xFF0000FF);
    expect(await readSteps(page)).toBe(2);

    await page.keyboard.press("ControlOrMeta+z");

    await expect(property(page, "Color")).toHaveValue("0xE1E1E1FF");
    expect(await readSteps(page)).toBe(1);
  });

  test("keep an undo of typing in the field it is asked in, whatever was typed in the others before", async ({ page }) => {
    await addTextDraw(page, "Text");
    await property(page, "Position X").fill("55");
    await page.keyboard.press("Enter");
    await property(page, "Text").click();
    await page.keyboard.press("End");
    await page.keyboard.type("s");

    for (let press = 0; press < 4; press++) {
      await page.keyboard.press("ControlOrMeta+z");
    }

    await expect(property(page, "Text")).toBeFocused();
    await expect(property(page, "Text")).toHaveValue("TextDraw");
    await expect(property(page, "Position X")).toHaveValue("55");
    expect((await readTextDraws(page))[0]!.position.x).toBe(55);
  });

  test("show a number of six characters whole beside another, and cut a longer one with an ellipsis", async ({ page }) => {
    await addTextDraw(page, "Text");

    const field = property(page, "Position Y");

    await field.fill("101.25");
    await page.keyboard.press("Enter");
    await layer(page, "TextDraw1").click();

    expect(await field.evaluate(input => input.scrollWidth <= input.clientWidth)).toBe(true);

    await field.fill("-1234.5678");
    await page.keyboard.press("Enter");
    await layer(page, "TextDraw1").click();

    expect(await field.evaluate(input => input.scrollWidth > input.clientWidth)).toBe(true);
    await expect(field).toHaveCSS("text-overflow", "ellipsis");
  });

  test("leave a number as it is when what is typed is not one, and say so", async ({ page }) => {
    await addTextDraw(page, "Text");

    const before = await property(page, "Position Y").inputValue();

    await property(page, "Position Y").fill("high");
    await page.keyboard.press("Enter");

    await expect(page.getByRole("alert")).toHaveText("That is not a number.");

    await page.keyboard.press("Tab");

    await expect(page.getByRole("alert")).toBeHidden();
    await expect(property(page, "Position Y")).toHaveValue(before);
    expect(await readSteps(page)).toBe(1);
  });

  test("bring what is wrong with a color into view, where its field is at the lower edge of the panel", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 700 });
    await addTextDraw(page, "Model preview");

    const color = property(page, "Color");
    const panel = page.getByRole("complementary", { name: "Properties" });

    await color.fill("red");
    await page.keyboard.press("Enter");

    await expect.poll(async () => {
      const [said, around] = [await page.getByRole("alert").boundingBox(), await panel.boundingBox()];

      return said !== null && around !== null && said.y + said.height <= around.y + around.height;
    }).toBe(true);
  });

  test("step a number with the arrow keys, more with Shift and less with Alt, a run of presses one step", async ({ page }) => {
    await addTextDraw(page, "Text");
    await property(page, "Letter size Y").focus();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Shift+ArrowUp");
    await page.keyboard.press("Alt+ArrowDown");

    expect((await readTextDraws(page))[0]!.letterSize.y).toBe(Math.fround(1.229));
    await expect(property(page, "Letter size Y")).toHaveValue("1.229");
    expect(await readSteps(page)).toBe(2);

    await page.getByRole("button", { name: "Undo" }).click();

    expect((await readTextDraws(page))[0]!.letterSize.y).toBe(Math.fround(1.12));
  });

  test("start another step with an arrow key that is pressed after a rest", async ({ page }) => {
    await addTextDraw(page, "Text");
    await property(page, "Letter size Y").focus();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await page.waitForTimeout(700);
    await page.keyboard.press("ArrowUp");

    expect((await readTextDraws(page))[0]!.letterSize.y).toBe(Math.fround(1.15));
    expect(await readSteps(page)).toBe(3);

    await page.keyboard.press("Tab");
    await page.getByRole("button", { name: "Undo" }).click();

    expect((await readTextDraws(page))[0]!.letterSize.y).toBe(Math.fround(1.14));
  });

  test("make one step of an arrow key that is held", async ({ page }) => {
    await addTextDraw(page, "Text");

    const before = (await readTextDraws(page))[0]!.position.x;

    await property(page, "Position X").focus();
    await page.keyboard.down("ArrowUp");
    await page.keyboard.down("ArrowUp");
    await page.keyboard.down("ArrowUp");
    await page.keyboard.up("ArrowUp");

    expect((await readTextDraws(page))[0]!.position.x).toBe(before + 3);
    expect(await readSteps(page)).toBe(2);
  });

  test("step a number with the wheel while its field has the focus, without scrolling the panel", async ({ page }) => {
    await addTextDraw(page, "Text");

    const field = property(page, "Shadow");

    await field.focus();
    await field.hover();
    await page.mouse.wheel(0, -100);
    await page.mouse.wheel(0, -100);

    await expect(field).toHaveValue("4");
    expect(await readSteps(page)).toBe(2);
  });

  test("step a number by how far a trackpad scrolls over its field, and not with each of its small turns", async ({ page }) => {
    await addTextDraw(page, "Text");

    const field = property(page, "Position X");
    const before = (await readTextDraws(page))[0]!.position.x;

    await field.focus();
    await field.hover();

    for (let turn = 0; turn < 21; turn++) {
      await page.mouse.wheel(0, -10);
    }

    await expect(field).toHaveValue(String(before + 2));
  });

  test("scrub a number by its label, as one gesture that undo takes back", async ({ page }) => {
    await addTextDraw(page, "Text");

    const before = (await readTextDraws(page))[0]!.position.x;

    await scrub(page, "Position X", 40);

    expect((await readTextDraws(page))[0]!.position.x).toBe(before + 40);

    await page.mouse.up();

    expect(await readSteps(page)).toBe(2);
    await expect(property(page, "Position X")).toHaveValue(String(before + 40));

    await page.keyboard.press("ControlOrMeta+z");

    expect((await readTextDraws(page))[0]!.position.x).toBe(before);
  });

  test("give a scrub up on Escape, which keeps what is selected", async ({ page }) => {
    await addTextDraw(page, "Text");

    const before = (await readTextDraws(page))[0]!.position.y;

    await scrub(page, "Position Y", -25);
    await page.keyboard.press("Escape");
    await page.mouse.up();

    expect((await readTextDraws(page))[0]!.position.y).toBe(before);
    expect(await readSteps(page)).toBe(1);
    await expect(page.getByRole("status")).toHaveText("1 TextDraw, 1 selected");
  });

  test("show what several TextDraws share and Mixed where they differ, and apply an edit to all of them", async ({ page }) => {
    await addTextDraw(page, "Text");
    await addTextDraw(page, "Text");
    await property(page, "Position X").fill("40");
    await page.keyboard.press("Enter");
    await layer(page, "TextDraw1").click({ modifiers: ["ControlOrMeta"] });

    await expect(property(page, "Position X")).toHaveValue("");
    await expect(property(page, "Position X")).toHaveAttribute("placeholder", "Mixed");
    await expect(property(page, "Letter size X")).toHaveValue("0.48");

    await property(page, "Position Y").fill("300");
    await page.keyboard.press("Enter");
    await property(page, "Position X").focus();
    await page.keyboard.press("ArrowUp");

    const [first, second] = await readTextDraws(page);

    expect([first!.position.y, second!.position.y]).toEqual([300, 300]);
    expect(second!.position.x).toBe(41);
    expect(first!.position.x).not.toBe(41);
    await expect(property(page, "Position X")).toHaveAttribute("placeholder", "Mixed");
  });

  test("keep the tokens of a text visible, type ~n~ on Enter and count its bytes, one step for a stay in the field", async ({ page }) => {
    await addTextDraw(page, "Text");

    const text = property(page, "Text");

    await text.fill("~r~Wasted");
    await text.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Again");

    await expect(text).toHaveValue("~r~Wasted~n~Again");
    await expect(page.getByText("17 / 799")).toBeVisible();
    expect((await readTextDraws(page))[0]!.text).toBe("~r~Wasted~n~Again");
    expect(await readSteps(page)).toBe(2);
    await expect(layer(page, "TextDraw1")).toContainText("~r~Wasted~n~Again");
  });

  test("put ~n~ where the caret is, and leave the caret after it", async ({ page }) => {
    await addTextDraw(page, "Text");

    const text = property(page, "Text");

    await text.fill("AB");
    await text.press("ArrowLeft");
    await page.keyboard.press("Enter");
    await page.keyboard.type("x");

    await expect(text).toHaveValue("A~n~xB");
  });

  test("take a color typed with or without its alpha, and write it as Pawn does", async ({ page }) => {
    await addTextDraw(page, "Text");
    await property(page, "Color").fill("#36682C");
    await page.keyboard.press("Enter");

    await expect(property(page, "Color")).toHaveValue("0x36682CFF");
    expect((await readTextDraws(page))[0]!.color).toBe(0x36682CFF);

    await property(page, "Color").fill("333333");
    await page.keyboard.press("Enter");

    await expect(property(page, "Color")).toHaveValue("0x333333FF");

    await property(page, "Color").fill("-16776961");
    await page.keyboard.press("Enter");

    await expect(property(page, "Color")).toHaveValue("0xFF0000FF");

    await property(page, "Color").fill("crimson");
    await page.keyboard.press("Enter");

    await expect(property(page, "Color")).toHaveAttribute("aria-invalid", "true");
    expect((await readTextDraws(page))[0]!.color).toBe(0xFF0000FF);
  });

  test("pick a color from the picker: one of the game's at a click, and any by a drag that is one step", async ({ page }) => {
    await addTextDraw(page, "Box");
    await page.getByRole("button", { name: "Pick the box color" }).click();
    await page.getByRole("button", { name: /^Red of ~r~/ }).click();

    await expect(property(page, "Box color")).toHaveValue("0xB4191DFF");

    const steps = await readSteps(page);
    const alpha = (await page.getByRole("slider", { name: "Alpha" }).boundingBox())!;

    await page.mouse.move(alpha.x + alpha.width - 2, alpha.y + alpha.height / 2);
    await page.mouse.down();
    await page.mouse.move(alpha.x + alpha.width / 2, alpha.y + alpha.height / 2, { steps: 6 });
    await page.mouse.move(alpha.x - 20, alpha.y + alpha.height / 2, { steps: 6 });
    await page.mouse.up();

    await expect(property(page, "Box color")).toHaveValue("0xB4191D00");
    expect(await readSteps(page)).toBe(steps + 1);

    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Undo" }).click();

    await expect(property(page, "Box color")).toHaveValue("0xB4191DFF");
  });

  test("call the text size by what it means for the alignment and the font", async ({ page }) => {
    const size = page.getByRole("complementary", { name: "Properties" }).getByRole("region", { name: "Text size" });

    await addTextDraw(page, "Text");

    await expect(size).toContainText("Right edge");
    await expect(size).toContainText("Click height");

    await page.getByRole("button", { name: "Center", exact: true }).click();

    await expect(size).not.toContainText("Right edge");
    await expect(size).toContainText("Width");

    await page.getByRole("combobox", { name: "Font" }).click();
    await page.getByRole("option", { name: "4 · Sprite" }).click();

    await expect(size).toContainText("Width");
    await expect(size).toContainText("Height");
    await expect(size).not.toContainText("Click height");
    expect((await readTextDraws(page))[0]!.font).toBe(4);
  });

  test("show what the game reads for what is selected, and leave the rest out", async ({ page }) => {
    const panel = page.getByRole("complementary", { name: "Properties" });

    await addTextDraw(page, "Text");

    await expect(property(page, "Letter size X")).toBeVisible();
    await expect(property(page, "Box color")).toBeHidden();
    await expect(panel.getByRole("region", { name: "Model preview" })).toBeHidden();

    await panel.getByRole("switch", { name: "Use box" }).click();

    await expect(property(page, "Box color")).toBeVisible();

    await panel.getByRole("combobox", { name: "Font" }).click();
    await page.getByRole("option", { name: "5 · Model preview" }).click();

    await expect(property(page, "Letter size X")).toBeHidden();
    await expect(property(page, "Box color")).toBeHidden();
    await expect(property(page, "Model number")).toBeVisible();

    await property(page, "Model number").fill("411");
    await page.keyboard.press("Enter");

    await expect(property(page, "Vehicle color 1")).toBeVisible();
    await expect(panel.getByRole("button", { name: /ignored by the game/ })).toHaveCount(0);

    await property(page, "Model number").fill("0");
    await page.keyboard.press("Enter");

    await expect(property(page, "Vehicle color 1")).toBeHidden();
  });

  test("mark what the game ignores, say why, and still take an edit of it, once the settings have it shown", async ({ page }) => {
    const panel = page.getByRole("complementary", { name: "Properties" });
    const dialog = await openSettings(page, "Editor");

    await dialog.getByRole("switch", { name: "Show what the game ignores" }).click();
    await closeSettings(page);

    await addTextDraw(page, "Sprite");

    const mark = panel.getByRole("button", { name: /^Letter size: ignored by the game/ });

    await expect(mark).toBeVisible();
    await expect(panel.getByRole("button", { name: /^Model preview: ignored by the game/ })).toBeVisible();

    await mark.hover();

    await expect(page.getByText("A sprite does not read the letter size.")).toBeVisible();

    await property(page, "Letter size X").fill("2");
    await page.keyboard.press("Enter");

    expect((await readTextDraws(page))[0]!.letterSize.x).toBe(2);
  });

  test("say which of the outline and the shadow is in effect", async ({ page }) => {
    const panel = page.getByRole("complementary", { name: "Properties" });

    await addTextDraw(page, "Text");

    await expect(panel.getByText("The shadow is in effect.")).toBeVisible();

    await property(page, "Outline").fill("1");
    await page.keyboard.press("Enter");

    await expect(panel.getByText(/^The outline is in effect\./)).toBeVisible();
    await expect(property(page, "Shadow")).toBeHidden();
  });

  test("give what was typed to the TextDraw it was typed for when another is clicked in the list", async ({ page }) => {
    await addTextDraw(page, "Text");
    await addTextDraw(page, "Text");
    await property(page, "Position X").fill("77");
    await layer(page, "TextDraw1").click();

    const [first, second] = await readTextDraws(page);

    expect(second!.position.x).toBe(77);
    expect(first!.position.x).not.toBe(77);
    await expect(property(page, "Name")).toHaveValue("TextDraw1");
  });

  test("rename the selected TextDraw, unless another has the name", async ({ page }) => {
    await addTextDraw(page, "Text");
    await addTextDraw(page, "Text");
    await property(page, "Name").fill("TextDraw1");

    await expect(page.getByRole("alert")).toHaveText("Another TextDraw is named TextDraw1.");

    await page.keyboard.press("Enter");

    expect((await readTextDraws(page))[1]!.name).toBe("TextDraw2");

    // A name that cannot be taken is still being typed.
    await expect(property(page, "Name")).toBeFocused();

    await property(page, "Name").fill("Speed");
    await page.keyboard.press("Enter");

    await expect(layer(page, "Speed")).toBeVisible();
    await page.keyboard.press("b");
    await expect(page.locator("[data-slot=tool-status]")).toBeVisible();
    await expect(property(page, "Name")).toHaveValue("Speed");

    // A number goes on being typed in after Enter.
    await property(page, "Position X").fill("30");
    await page.keyboard.press("Enter");
    await expect(property(page, "Position X")).toBeFocused();
  });

  test("say under the color of a see-through sprite that the game draws it solid after a box, until it hides what is behind it", async ({ page }) => {
    const note = page.getByRole("complementary", { name: "Properties" }).getByText("The game draws it solid, though its color is see-through", { exact: false });

    await setTextDraws(page, [
      { name: "Panel", text: "_", useBox: true, textSize: { x: 200, y: 0 }, letterSize: { x: 0, y: 5 } },
      { name: "Track", font: 4, text: "LD_SPAC:white", textSize: { x: 100, y: 5 }, color: 0xFFFFFFFF },
    ]);
    await layer(page, "Track").click();
    await property(page, "Color").fill("#FFFFFF30");
    await page.keyboard.press("Enter");
    await expect(note).toContainText("the box of Panel is drawn before it");

    await property(page, "Color").fill("#FFFFFFFF");
    await page.keyboard.press("Enter");
    await expect(note).toHaveCount(0);
  });

  test("are those of the picture and those of the texts of a card, each compared and changed among the ones that have them", async ({ page }) => {
    await setTextDraws(page, [
      { name: "Car", font: 5, preview: { model: 411, rotation: { x: -15, y: 0, z: -35 }, zoom: 1, vehicleColors: [3, 1] } },
      { name: "Name", text: "Infernus", letterSize: { x: 0.3, y: 1.2 } },
      { name: "Price", text: "$95,000", letterSize: { x: 0.3, y: 1.2 } },
    ]);
    await page.keyboard.press("ControlOrMeta+a");

    await expect(property(page, "Model number")).toHaveValue("411");
    await expect(property(page, "Vehicle color 1")).toHaveValue("3");
    await expect(property(page, "Letter size X")).toHaveValue("0.3");
    await expect(page.getByRole("complementary", { name: "Properties" }).getByText("Infernus", { exact: true }).first()).toBeVisible();

    await property(page, "Letter size X").fill("0.5");
    await page.keyboard.press("Enter");
    await property(page, "Model number").fill("415");
    await page.keyboard.press("Enter");

    const [car, name] = await readTextDraws(page);

    expect([car!.preview.model, car!.letterSize.x]).toEqual([415, Math.fround(0.48)]);
    expect([name!.preview.model, name!.letterSize.x]).toEqual([0, 0.5]);
  });
});
