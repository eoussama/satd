import { describe, expect, it, vi } from "vitest";

import { workKeyboard } from "./keyboard.ts";
import { reveal, revealFields, revealFocused } from "./reveal.ts";



describe("bringing an element into view", () => {
  it("should scroll no further than it takes for the element to show", () => {
    const element = document.createElement("div");

    element.scrollIntoView = vi.fn();
    reveal(element);

    expect(element.scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: "nearest" });
  });

  it("should do nothing as the element goes away", () => {
    expect(() => reveal(null)).not.toThrow();
  });
});

describe("bringing what has the focus into view", () => {
  it("should scroll to all of it, both ways, as far as it takes and no further", () => {
    const scrollIntoView = vi.fn();
    const target = Object.assign(document.createElement("button"), { scrollIntoView });

    revealFocused({ target });

    expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: "nearest", inline: "nearest" });
  });
});

describe("bringing a field into view", () => {
  it("should scroll to all of a field the keyboard went to, and to none that is clicked and nothing else", () => {
    const stop = revealFields();
    const [field, button] = [document.createElement("input"), document.createElement("button")];
    const scroll = vi.fn();

    for (const element of [field, button]) {
      element.scrollIntoView = scroll;
      document.body.append(element);
    }

    workKeyboard(false);
    field.focus();

    expect(scroll).not.toHaveBeenCalled();

    workKeyboard();
    button.focus();

    expect(scroll).not.toHaveBeenCalled();

    field.focus();

    expect(scroll).toHaveBeenCalledExactlyOnceWith({ block: "nearest" });

    stop();
    workKeyboard(false);
    document.body.replaceChildren();
  });
});
