import { afterEach, describe, expect, it, vi } from "vitest";

import { isReachable, listStops } from "./stops.helper.ts";



describe("what the Tab key stops at", () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  it("should be listed in the order of the page, without what is kept out of it", () => {
    document.body.innerHTML = "<button id='a'></button><button id='b' tabindex='-1'></button><p>x</p><a id='c' href='#'></a><div id='d' tabindex='0'></div><input id='e'>";

    expect(listStops(document.body).map(stop => stop.id)).toEqual(["a", "c", "d", "e"]);
  });

  it("should have those of what lies beside the editor, which are out of the order until the focus comes", () => {
    document.body.innerHTML = "<div role='dialog'><button id='a' tabindex='-1' data-tabindex='0'></button><button id='b' tabindex='-1'></button></div>";

    expect(listStops(document.body).map(stop => stop.id)).toEqual(["a"]);
  });

  it("should be told from what cannot be gone to now, without asking the browser for what Safari cannot tell before version 17.4", () => {
    vi.spyOn(Element.prototype, "checkVisibility").mockImplementation(() => {
      throw new TypeError("element.checkVisibility is not a function");
    });
    document.body.innerHTML = "<button id='a'></button><button id='b' disabled></button><div style='display: none'><button id='c'></button></div><div inert><button id='d'></button></div><div style='visibility: hidden'><button id='e'></button></div>";

    expect(listStops(document.body).filter(isReachable).map(stop => stop.id)).toEqual(["a"]);
    expect(isReachable(document.createElement("button"))).toBe(false);
  });
});
