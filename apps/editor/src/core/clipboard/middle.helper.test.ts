import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { keepMiddleButton } from "./middle.helper.ts";



describe("the middle button on the canvas", () => {
  const pasted = vi.fn();
  let canvas: HTMLElement;
  let field: HTMLElement;
  let stop: () => void;
  let now = 0;

  /**
   * @description
   * Tell of something that happens a moment after what happened last
   *
   * @param target - What it happens on
   * @param event - What happens
   * @param after - How long after, in milliseconds
   * @returns The event
   */
  const tell = (target: Element, event: Event, after: number = 10): Event => {
    now += after;
    target.dispatchEvent(Object.defineProperty(event, "timeStamp", { value: now }));

    return event;
  };

  const press = (target: Element, button: number = 1): Event => tell(target, new MouseEvent("mousedown", { bubbles: true, button }));
  const release = (target: Element, button: number = 1): Event => tell(target, new MouseEvent("mouseup", { bubbles: true, button }));
  const paste = (target: Element, after?: number): Event => tell(target, new Event("paste", { bubbles: true, cancelable: true }), after);

  beforeEach(() => {
    now = 1000;
    document.body.innerHTML = "<div id=\"canvas\"><i></i></div><textarea></textarea>";
    canvas = document.querySelector("#canvas")!;
    field = document.querySelector("textarea")!;
    stop = keepMiddleButton(canvas);
    pasted.mockClear();
    window.addEventListener("paste", pasted);
  });

  afterEach(() => {
    stop();
    window.removeEventListener("paste", pasted);
    document.body.innerHTML = "";
  });

  it("should paste nothing once it is let go, in the page and in the field that has the focus", () => {
    for (const target of [document.body, field]) {
      press(canvas.firstElementChild!);
      release(document.body);

      expect(paste(target).defaultPrevented).toBe(true);
    }

    expect(pasted).not.toHaveBeenCalled();
  });

  it("should paste nothing while it is down either", () => {
    press(canvas);

    expect(paste(field).defaultPrevented).toBe(true);
  });

  it("should not keep a paste that is asked for with the keys a moment later", () => {
    press(canvas);
    release(canvas);

    expect(paste(field, 400).defaultPrevented).toBe(false);
    expect(pasted).toHaveBeenCalledTimes(1);
  });

  it("should paste as ever in a field, and so should any other button leave a paste alone", () => {
    press(field);
    release(field);

    expect(paste(field).defaultPrevented).toBe(false);

    press(canvas, 0);
    release(canvas, 0);

    expect(paste(field).defaultPrevented).toBe(false);
  });

  it("should be left alone once it is no longer kept", () => {
    stop();
    press(canvas);
    release(canvas);

    expect(paste(field).defaultPrevented).toBe(false);
  });
});
