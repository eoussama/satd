import { describe, expect, it, vi } from "vitest";

import { reveal, revealFocused, revealStop } from "./reveal.ts";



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

describe("bringing what the keys went to into view", () => {
  /**
   * @description
   * Put a button in a list that scrolls, 200 pixels high
   *
   * @param top - Where the button is, from the top of the list
   * @param height - How tall the button is
   * @param overflowY - What the list does with what is too much for it
   * @returns How far the list has scrolled once the button had the focus, from 100 before
   */
  function scroll(top: number, height: number = 24, overflowY: string = "auto"): number {
    const [list, button] = [document.createElement("div"), document.createElement("button")];

    list.append(button);
    document.body.replaceChildren(list);
    list.style.overflowY = overflowY;
    Object.defineProperties(list, { scrollHeight: { value: 1000 }, clientHeight: { value: 200 } });
    list.scrollTop = 100;
    vi.spyOn(list, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 50, 200, 200));
    vi.spyOn(button, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 50 + top, 100, height));
    revealStop(button);

    return list.scrollTop;
  }

  it("should scroll the list as far as the button and its frame take, up or down, and not when both show", () => {
    expect(scroll(175)).toBe(103);
    expect(scroll(190)).toBe(118);
    expect(scroll(2)).toBe(98);
    expect(scroll(100)).toBe(100);
  });

  it("should leave what is taller than its list, and a list that does not scroll, as they are", () => {
    expect(scroll(-20, 300)).toBe(100);
    expect(scroll(190, 24, "hidden")).toBe(100);
    expect(() => revealStop(window)).not.toThrow();
  });
});
