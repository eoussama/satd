import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { keepPressedSelection } from "./press.helper.ts";



/**
 * @description
 * Press the button of the mouse over a field and let it go, with what happens to the field in between
 *
 * @param field - The field
 * @param between - What happens to it
 * @returns Whether the browser is left to put the cursor where the click was
 */
function click(field: HTMLInputElement, between: () => void = () => {}): boolean {
  field.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
  field.focus();
  between();

  return field.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true }));
}

describe("the selection of a field that is clicked", () => {
  let field: HTMLInputElement;
  let stop: () => void;

  beforeEach(() => {
    field = document.createElement("input");
    field.value = "10";
    document.body.append(field);
    stop = keepPressedSelection();
  });

  afterEach(() => {
    stop();
    field.remove();
  });

  it("should stay all of it when the click that gave the field the focus selected all of it", () => {
    expect(click(field, () => field.select())).toBe(false);
  });

  it("should be the browser's in a field that has the focus already, that nothing selects, or that part of was dragged over", () => {
    expect(click(field, () => field.setSelectionRange(1, 1))).toBe(true);

    field.select();
    expect(click(field)).toBe(true);

    field.blur();
    expect(click(field, () => field.setSelectionRange(0, 1))).toBe(true);
  });

  it("should be the browser's again once nobody watches", () => {
    stop();

    expect(click(field, () => field.select())).toBe(true);
  });
});
