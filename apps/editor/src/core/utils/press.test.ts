import { afterEach, describe, expect, it, vi } from "vitest";
import { holdPress, isMainHeld, isMainPress, isMenuPress } from "./press.ts";



describe("a press of the main button", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should be one of the left button, a finger or a pen, and of no other button", () => {
    expect(isMainPress(new PointerEvent("pointerdown", { button: 0 }))).toBe(true);
    expect(isMainPress(new PointerEvent("pointerdown", { button: 1 }))).toBe(false);
    expect(isMainPress(new PointerEvent("pointerdown", { button: 2 }))).toBe(false);
  });

  it("should be none with Control held on Apple's systems, where that opens a menu", () => {
    vi.stubGlobal("navigator", { platform: "Win32" });
    expect(isMainPress(new PointerEvent("pointerdown", { button: 0, ctrlKey: true }))).toBe(true);

    vi.stubGlobal("navigator", { platform: "MacIntel" });
    expect(isMainPress(new PointerEvent("pointerdown", { button: 0, ctrlKey: true }))).toBe(false);
    expect(isMainPress(new PointerEvent("pointerdown", { button: 0, metaKey: true }))).toBe(true);
  });

  it("should ask for a menu with the right button, and with Control held on Apple's systems", () => {
    vi.stubGlobal("navigator", { platform: "Win32" });
    expect([{ button: 2 }, { button: 0 }, { button: 1 }, { button: 0, ctrlKey: true }].map(init => isMenuPress(new PointerEvent("pointerdown", init)))).toEqual([true, false, false, false]);

    vi.stubGlobal("navigator", { platform: "MacIntel" });
    expect(isMenuPress(new PointerEvent("pointerdown", { button: 0, ctrlKey: true }))).toBe(true);
  });

  it("should be all for what it is on where that is dragged, which has the focus then", () => {
    const line = document.body.appendChild(document.createElement("div"));
    const press = { button: 0, ctrlKey: false, currentTarget: line, preventDefault: vi.fn() };

    line.tabIndex = 0;
    holdPress({ ...press, button: 2 });

    expect(press.preventDefault).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(document.body);

    holdPress(press);

    expect(press.preventDefault).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(line);

    line.remove();
  });

  it("should be held for as long as its button is down, whatever other one is", () => {
    expect(isMainHeld(new PointerEvent("pointermove", { buttons: 1 }))).toBe(true);
    expect(isMainHeld(new PointerEvent("pointermove", { buttons: 3 }))).toBe(true);
    expect(isMainHeld(new PointerEvent("pointermove", { buttons: 2 }))).toBe(false);
    expect(isMainHeld(new PointerEvent("pointermove"))).toBe(false);
  });
});
