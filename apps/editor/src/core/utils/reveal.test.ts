import { describe, expect, it, vi } from "vitest";

import { reveal } from "./reveal.ts";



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
