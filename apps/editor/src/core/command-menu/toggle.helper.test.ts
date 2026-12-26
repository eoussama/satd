import { afterEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { toggleMenu } from "./toggle.helper.ts";



describe("opening the command menu", () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.useRealTimers();
  });

  it("should open it when it is closed, and close it when it is open", () => {
    toggleMenu();

    expect(useDialogStore.getState().menu).toBe(true);

    toggleMenu();

    expect(useDialogStore.getState().menu).toBe(false);
  });

  it("should not open it in the middle of a drag", () => {
    useDocumentStore.getState().beginGesture("Move");
    toggleMenu();

    expect(useDialogStore.getState().menu).toBe(false);

    useDocumentStore.getState().commitGesture();
    toggleMenu();

    expect(useDialogStore.getState().menu).toBe(true);
  });

  it("should close a menu that is open first, the way Escape does, and wait for the focus to be back at its button", () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame"] });
    document.body.innerHTML = "<button>Edit</button><div role='menu'><div role='menuitem' tabindex='0'>Cut</div></div>";

    const item = document.querySelector<HTMLElement>("[role=menuitem]");
    const pressed = vi.fn();

    item?.focus();
    document.querySelector("[role=menu]")?.addEventListener("keydown", event => pressed((event as KeyboardEvent).key));
    toggleMenu();
    vi.advanceTimersToNextFrame();

    expect(pressed).toHaveBeenCalledWith("Escape");
    expect(useDialogStore.getState().menu).toBe(false);

    document.querySelector("button")?.focus();
    vi.advanceTimersToNextFrame();

    expect(useDialogStore.getState().menu).toBe(true);
  });
});
