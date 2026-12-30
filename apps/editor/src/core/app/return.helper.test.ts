import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { watchReturn } from "./return.helper.ts";



/**
 * @description
 * Have the page show, as a browser tells of it
 *
 * @param persisted - Whether the browser had put the page away
 */
function show(persisted: boolean): void {
  window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted }));
}

describe("coming back to the editor", () => {
  const reload = vi.fn();

  beforeEach(() => {
    vi.spyOn(window.location, "reload").mockImplementation(reload);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    reload.mockClear();
  });

  it("should open it anew where the browser had put the page away, and leave a page that was just opened", () => {
    const stop = watchReturn();

    show(false);

    expect(reload).not.toHaveBeenCalled();

    show(true);

    expect(reload).toHaveBeenCalledOnce();

    stop();
    show(true);

    expect(reload).toHaveBeenCalledOnce();
  });
});
