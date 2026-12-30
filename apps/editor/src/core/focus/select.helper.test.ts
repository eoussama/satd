import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { keepSelected } from "./select.helper.ts";



/**
 * @description
 * Click a field as a browser does: the caret goes where it was clicked as the button goes down, or as it goes up unless the page keeps that
 * from it, which is what Safari does with a press on what is selected. Or what was dragged over is selected.
 *
 * @param field - The field
 * @param start - Where the button went down, counted in characters
 * @param end - Where it was let go of
 * @param isLate - Whether the caret is put there as the button goes up, and as it goes down unless given
 */
function click(field: HTMLInputElement, start: number, end: number = start, isLate: boolean = false): void {
  const release = new MouseEvent("mouseup", { bubbles: true, cancelable: true });

  field.dispatchEvent(new Event("pointerdown", { bubbles: true }));
  field.focus();

  if (!isLate) {
    field.setSelectionRange(start, end);
  }

  field.dispatchEvent(release);

  if (isLate && !release.defaultPrevented) {
    field.setSelectionRange(start, end);
  }
}

/**
 * @description
 * Read what is selected in a field
 *
 * @param field - The field
 * @returns The characters it starts and ends at
 */
function read(field: HTMLInputElement): ReadonlyArray<number | null> {
  return [field.selectionStart, field.selectionEnd];
}

describe("what a field has selected once it is clicked", () => {
  let field: HTMLInputElement;
  let stop: () => void;

  beforeEach(() => {
    field = document.createElement("input");
    field.value = "1280";
    document.body.replaceChildren(field);
    stop = keepSelected();
  });

  afterEach(() => {
    stop();
  });

  it("should be all of it where the field selects it as it takes the focus", () => {
    field.addEventListener("focus", () => field.select());
    click(field, 2);

    expect(read(field)).toEqual([0, 4]);
  });

  it("should be all of it in Safari, and a caret there with the next click", () => {
    field.addEventListener("focus", () => field.select());
    click(field, 2, 2, true);

    expect(read(field)).toEqual([0, 4]);

    click(field, 2, 2, true);

    expect(read(field)).toEqual([2, 2]);
  });

  it("should be what was dragged over, and where a second click put the caret", () => {
    field.addEventListener("focus", () => field.select());
    click(field, 1, 3);

    expect(read(field)).toEqual([1, 3]);

    click(field, 2);

    expect(read(field)).toEqual([2, 2]);
  });

  it("should be nothing in a field that selects nothing by itself", () => {
    click(field, 2);

    expect(read(field)).toEqual([2, 2]);
  });

  it("should be nothing in such a field that was left with all of it selected either, as a search is that is gone to again with its shortcut", () => {
    const other = document.body.appendChild(document.createElement("button"));

    field.focus();
    field.select();
    other.focus();
    click(field, 2, 2, true);

    expect(read(field)).toEqual([2, 2]);
  });

  it("should be all of it again in a field that selects it by itself and was left so", () => {
    const other = document.body.appendChild(document.createElement("button"));

    field.addEventListener("focus", () => field.select());
    click(field, 2, 2, true);
    other.focus();
    click(field, 3, 3, true);

    expect(read(field)).toEqual([0, 4]);
  });
});
