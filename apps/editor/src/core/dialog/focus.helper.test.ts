import { afterEach, describe, expect, it } from "vitest";
import { findFirstFocus } from "./focus.helper.ts";



describe("what has the focus first in what opens", () => {
  afterEach(() => void document.body.replaceChildren());

  it("should be what is marked in there, and the first that can have it where nothing is or it is disabled", () => {
    document.body.innerHTML = "<div data-slot=\"dialog-content\" data-open><button>One</button><button data-first-focus>Two</button></div>";
    expect(findFirstFocus()).toBe(document.querySelectorAll("button")[1]);

    document.querySelectorAll("button")[1]!.disabled = true;
    expect(findFirstFocus()).toBe(true);
  });

  it("should be in what opened beside a field of a dialog, and not in the dialog", () => {
    document.body.innerHTML = "<div data-slot=\"dialog-content\" data-open><button data-first-focus>Screen</button></div><div data-slot=\"popover-content\" data-open><input data-first-focus></div>";
    expect(findFirstFocus()).toBe(document.querySelector("input"));
  });

  it("should not be in what is closing", () => {
    document.body.innerHTML = "<div data-slot=\"dialog-content\" data-open><button data-first-focus>New</button></div><div data-slot=\"dialog-content\" data-closed><button data-first-focus>Old</button></div>";
    expect(findFirstFocus()).toBe(document.querySelector("button"));
  });
});
