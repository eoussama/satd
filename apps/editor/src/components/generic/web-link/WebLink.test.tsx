import type { IToastRecording } from "../../../test/toasts.ts";

import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { toastManager } from "../../../core/toast/toast.helper.ts";
import { recordToasts } from "../../../test/toasts.ts";
import WebLink from "./WebLink.tsx";



let recording: IToastRecording;

/**
 * @description
 * Click the link with a button of the mouse, and tell whether the link was kept from opening
 *
 * @param type - The kind of click: the one of the main button, or the one of any other
 * @param button - The button that is clicked
 * @returns True if the click was kept from opening the link, false if the link opens
 */
function click(type: "auxclick" | "click", button: number = 0): boolean {
  const event = new MouseEvent(type, { button, bubbles: true, cancelable: true });

  fireEvent(screen.getByRole("link", { name: "Repository" }), event);

  return event.defaultPrevented;
}

describe("a link to the web", () => {
  beforeEach(() => {
    recording = recordToasts();
    render(<WebLink href="https://github.com/eoussama/satd" className="underline">Repository</WebLink>);
  });

  afterEach(() => {
    recording.stop();
    vi.unstubAllGlobals();
  });

  it("should go where it is told, in a tab of its own, styled as it is told", () => {
    const link = screen.getByRole<HTMLAnchorElement>("link", { name: "Repository" });

    expect(link.href).toBe("https://github.com/eoussama/satd");
    expect(link.target).toBe("_blank");
    expect(link.rel).toBe("noreferrer");
    expect(link.className).toBe("underline");
  });

  it("should open with a network, and say nothing", () => {
    vi.stubGlobal("navigator", { onLine: true });

    expect(click("click")).toBe(false);
    expect(click("auxclick", 1)).toBe(false);
    expect(recording.toasts).toEqual([]);
  });

  it("should hand on what else a link takes, and tell of its clicks after its own part is done", () => {
    const onClick = vi.fn((event: { defaultPrevented: boolean }) => event.defaultPrevented);
    const onAuxClick = vi.fn();

    vi.stubGlobal("navigator", { onLine: false });
    render(<WebLink href="https://github.com/eoussama" id="author" onClick={onClick} onAuxClick={onAuxClick}>Author</WebLink>);

    const link = screen.getByRole("link", { name: "Author" });

    fireEvent.click(link);
    fireEvent(link, new MouseEvent("auxclick", { button: 2, bubbles: true, cancelable: true }));

    expect(link.id).toBe("author");
    expect(onClick).toHaveReturnedWith(true);
    expect(onAuxClick).toHaveBeenCalledTimes(1);
  });

  it("should tell as it opens, whichever button of the mouse opens it, and not where it opens nothing", () => {
    const onFollow = vi.fn();

    render(<WebLink href="https://github.com/eoussama" onFollow={onFollow}>Author</WebLink>);

    const link = screen.getByRole("link", { name: "Author" });

    // The link itself is kept from opening: a test asks nothing of the web.
    window.addEventListener("click", event => event.preventDefault(), { once: true });
    fireEvent.click(link);
    fireEvent(link, new MouseEvent("auxclick", { button: 1, bubbles: true, cancelable: true }));
    fireEvent(link, new MouseEvent("auxclick", { button: 2, bubbles: true, cancelable: true }));

    expect(onFollow).toHaveBeenCalledTimes(2);

    vi.stubGlobal("navigator", { onLine: false });
    fireEvent.click(link);

    expect(onFollow).toHaveBeenCalledTimes(2);
  });

  it("should open nothing with no network, and say why", () => {
    vi.stubGlobal("navigator", { onLine: false });

    expect(click("click")).toBe(true);
    expect(recording.toasts.map(toast => [toast.description, toast.type])).toEqual([["This opens on the web, and there is no network", "info"]]);
  });

  it("should say so in place of the toast that did when it is asked for again", () => {
    const close = vi.spyOn(toastManager, "close");

    vi.stubGlobal("navigator", { onLine: false });
    click("click");

    const first = recording.toasts.at(-1)?.id;

    close.mockClear();
    click("click");

    expect(recording.toasts).toHaveLength(2);
    expect(close.mock.calls).toEqual([[first]]);
  });

  it("should open nothing in another tab from the wheel of the mouse either", () => {
    vi.stubGlobal("navigator", { onLine: false });

    expect(click("auxclick", 1)).toBe(true);
    expect(recording.toasts).toHaveLength(1);
  });

  it("should leave the menu of the right button alone with no network", () => {
    vi.stubGlobal("navigator", { onLine: false });

    expect(click("auxclick", 2)).toBe(false);
    expect(recording.toasts).toEqual([]);
  });
});
