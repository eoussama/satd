import { afterEach, describe, expect, it } from "vitest";

import { findFirstFocus } from "./focus.helper.ts";



describe("what a dialog gives the focus to first", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("should be what is marked in the dialog that is open, and not in the one it takes the place of", () => {
    document.body.innerHTML = `
      <div data-slot="dialog-content" data-closed><button data-first-focus>Copy</button></div>
      <div data-slot="dialog-content" data-open><button>Close</button><textarea data-first-focus></textarea></div>
    `;

    expect(findFirstFocus()).toBe(document.querySelector("textarea"));
  });

  it("should be what is marked in what opens beside a field too", () => {
    document.body.innerHTML = "<div data-slot=\"popover-content\" data-open><button>None</button><button data-first-focus>3</button></div>";

    expect(findFirstFocus()).toBe(document.querySelector("[data-first-focus]"));
  });

  it("should be in what opened beside a field of a dialog, and not in the dialog, which has something marked as well", () => {
    document.body.innerHTML = `
      <div data-slot="dialog-content" data-open><button data-first-focus>Screen</button></div>
      <div data-slot="popover-content" data-open><input data-first-focus></div>
    `;

    expect(findFirstFocus()).toBe(document.querySelector("input"));
  });

  it("should be left to the dialog when nothing is marked, or what is cannot have the focus", () => {
    expect(findFirstFocus()).toBe(true);

    document.body.innerHTML = "<div data-slot=\"dialog-content\" data-open><button data-first-focus disabled>Copy</button></div>";

    expect(findFirstFocus()).toBe(true);
  });
});
