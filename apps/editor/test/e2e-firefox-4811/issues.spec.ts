import { expect, test } from "@playwright/test";

import { addTextDraw, layer, layerAction, property, readSelection } from "./helpers/document.helper.ts";



test.describe("the issues", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("status")).toBeVisible();
  });

  test("are none for a new document, which the status bar says", async ({ page }) => {
    await expect(page.getByRole("contentinfo").getByRole("button", { name: "No issues" })).toBeVisible();
  });

  test("appear a moment after something is wrong, are listed with what is wrong, and go once it is fixed", async ({ page }) => {
    const count = page.getByRole("contentinfo").getByRole("button", { name: /issue/ });

    await addTextDraw(page, "Text");
    await property(page, "Text").fill("*");

    await expect(count).toHaveText("1 issue");

    await count.click();

    const issues = page.getByRole("list", { name: "Issues" });

    await expect(page.getByRole("tab", { name: /Issues/ })).toHaveAttribute("aria-selected", "true");
    await expect(issues.getByRole("button")).toHaveCount(1);
    await expect(issues.getByRole("button")).toContainText("TextDraw1");
    await expect(issues.getByRole("button")).toContainText("The text starts with an asterisk");
    await expect(issues.getByRole("button")).toHaveAttribute("data-severity", "error");

    await property(page, "Text").fill("Score");

    await expect(count).toHaveText("No issues");
    await expect(page.getByText("The game takes the document as it is.")).toBeVisible();
  });

  test("mark the row of the TextDraw they are with in the list of layers", async ({ page }) => {
    await addTextDraw(page, "Text");
    await addTextDraw(page, "Sprite");

    await expect(layer(page, "TextDraw2").locator("[data-severity]")).toHaveCount(0);

    await property(page, "Picture, texture").fill("no colon");

    await expect(layer(page, "TextDraw2").locator("[data-severity]")).toHaveAttribute("data-severity", "error");
    await expect(layer(page, "TextDraw1").locator("[data-severity]")).toHaveCount(0);
  });

  test("select the TextDraw of the issue that is clicked, whose properties show where to fix it", async ({ page }) => {
    await addTextDraw(page, "Text");
    await property(page, "Text").fill("*hidden");
    await addTextDraw(page, "Box");

    expect(await readSelection(page)).toEqual(["TextDraw2"]);

    await page.getByRole("contentinfo").getByRole("button", { name: "1 issue" }).click();
    await page.getByRole("list", { name: "Issues" }).getByRole("button").click();

    expect(await readSelection(page)).toEqual(["TextDraw1"]);
    await expect(property(page, "Text")).toHaveValue("*hidden");
  });

  test("are shown from the mark of a row too, and the layers again from their tab", async ({ page }) => {
    await addTextDraw(page, "Text");
    await property(page, "Text").fill("*");
    await layerAction(page, "TextDraw1", "issues").click();

    await expect(page.getByRole("list", { name: "Issues" })).toBeVisible();

    await page.getByRole("tab", { name: "Layers" }).click();

    await expect(page.getByRole("tree", { name: "Layers" })).toBeVisible();
  });

  test("are none for a text that ends in a space, which has a note among them and no mark anywhere else", async ({ page }) => {
    await addTextDraw(page, "Text");
    await property(page, "Text").fill("Hello ");
    await page.getByRole("tab", { name: "Issues" }).click();

    const note = page.getByRole("list", { name: "Issues" }).getByRole("button");

    await expect(note).toContainText("The space at its end is left out.");
    await expect(note).toHaveAttribute("data-severity", "note");
    await expect(page.getByRole("contentinfo").getByRole("button", { name: "No issues" })).toBeVisible();
    await expect(page.getByRole("tab", { name: /Issues/ })).toHaveText("Issues");

    await page.getByRole("tab", { name: "Layers" }).click();

    await expect(layer(page, "TextDraw1").locator("[data-severity]")).toHaveCount(0);
  });

  test("tell of a button that is clicked far beside where it shows, until its text size is set", async ({ page }) => {
    const count = page.getByRole("contentinfo").getByRole("button", { name: /issue/ });

    await addTextDraw(page, "Text");
    await expect(count).toHaveText("No issues");

    await page.getByRole("switch", { name: "Players can click it" }).click();
    await expect(count).toHaveText("1 issue");
    await count.click();
    await expect(page.getByRole("list", { name: "Issues" }).getByRole("button")).toContainText("Set its right edge and click height under Place. Until then a click far beside it counts as one on it.");

    await page.getByRole("spinbutton", { name: /^Right edge/ }).or(page.getByRole("textbox", { name: /^Right edge/ })).fill("350");
    await page.keyboard.press("Tab");
    await page.keyboard.type("12");
    await page.keyboard.press("Enter");
    await expect(count).toHaveText("No issues");
  });

  test("open where they are listed when that is collapsed, and when the side panel is closed", async ({ page }) => {
    const list = page.getByText("The game takes the document as it is.");

    for (const shortcut of ["ControlOrMeta+Shift+1", "ControlOrMeta+b"]) {
      await page.getByRole("tab", { name: "Layers" }).click();
      await page.keyboard.press(shortcut);
      await expect(page.getByText("No TextDraws yet")).toBeHidden();

      await page.getByRole("contentinfo").getByRole("button", { name: "No issues" }).click();

      await expect(list).toBeVisible();
    }
  });

  test("come back when the fix is undone", async ({ page }) => {
    const count = page.getByRole("contentinfo").getByRole("button", { name: /issue/ });

    // What is typed in one stay in the field is one step, so the field is left between the mistake and its fix.
    await addTextDraw(page, "Text");
    await property(page, "Text").fill("{FF0000}Red");
    await property(page, "Text").blur();

    await expect(count).toHaveText("1 issue");

    await property(page, "Text").fill("~r~Red");
    await property(page, "Text").blur();

    await expect(count).toHaveText("No issues");

    await page.keyboard.press("ControlOrMeta+z");

    await expect(count).toHaveText("1 issue");
    await expect(property(page, "Text")).toHaveValue("{FF0000}Red");
  });
});
