import { afterEach, describe, expect, it, vi } from "vitest";
import { isMainHeld, isMainPress } from "./press.ts";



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

  it("should be held for as long as its button is down, whatever other one is", () => {
    expect(isMainHeld(new PointerEvent("pointermove", { buttons: 1 }))).toBe(true);
    expect(isMainHeld(new PointerEvent("pointermove", { buttons: 3 }))).toBe(true);
    expect(isMainHeld(new PointerEvent("pointermove", { buttons: 2 }))).toBe(false);
    expect(isMainHeld(new PointerEvent("pointermove"))).toBe(false);
  });
});
