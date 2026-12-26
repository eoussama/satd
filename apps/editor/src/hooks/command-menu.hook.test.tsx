import type { RenderHookResult } from "@testing-library/react";
import type { KeyboardEvent } from "react";

import type { ICommandMenuHook } from "./command-menu.hook.ts";

import { EFont } from "@satd/model";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ECommand } from "../core/enums/command.enum.ts";
import { EDialog } from "../core/enums/dialog.enum.ts";
import { ETextDrawKind } from "../core/enums/textdraw-kind.enum.ts";
import { useAnnounceStore } from "../state/announce.state.ts";
import { useDialogStore } from "../state/dialog.state.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useMenuStore } from "../state/menu.state.ts";
import { useSettingsStore } from "../state/settings.state.ts";
import { useToolStore } from "../state/tool.state.ts";
import { useViewStore } from "../state/view.state.ts";
import { countSteps, fillDocument, readTextDraw } from "../test/menu.ts";
import { useCommandMenu } from "./command-menu.hook.ts";



describe("the command menu, as it is worked", () => {
  let hook: RenderHookResult<ICommandMenuHook, unknown>;

  /**
   * @description
   * Type something in the field, in place of what is in it
   *
   * @param text - What to type
   */
  function type(text: string): void {
    act(() => hook.result.current.type(text));
  }

  /**
   * @description
   * Press keys in the field, one after the other, and let a frame go by after each
   *
   * @param keys - The keys
   */
  function press(...keys: ReadonlyArray<string>): void {
    for (const key of keys) {
      const event = { key, code: "", ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, repeat: false, keyCode: 0, nativeEvent: { isComposing: false }, preventDefault: vi.fn(), stopPropagation: vi.fn() };

      act(() => hook.result.current.press(event as unknown as KeyboardEvent<HTMLInputElement>));
      act(() => vi.advanceTimersToNextFrame());
    }
  }

  /**
   * @description
   * Tell which row is on
   *
   * @returns What it is called, or undefined while none is
   */
  function on(): string | undefined {
    const { active, items } = hook.result.current;

    return items[active]?.title;
  }

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame"] });
    useDialogStore.getState().openMenu();
    hook = renderHook(() => useCommandMenu(""));
  });

  afterEach(() => {
    hook.unmount();
    vi.useRealTimers();
  });

  describe("the rows", () => {
    it("should open on a level it is asked to open on, which Escape closes, with what was typed by then", () => {
      act(() => useDialogStore.getState().openMenu("guide.new-vertical"));
      hook = renderHook(() => useCommandMenu("12"));

      expect(hook.result.current).toMatchObject({ depth: 0, text: "12", page: { title: "New vertical guide" } });
      expect(on()).toBe("Put it at 12");

      press("Escape");

      expect(useDialogStore.getState().menu).toBe(false);
    });

    it("should open on the first level where nothing opens the one it is asked for", () => {
      act(() => useDialogStore.getState().openMenu("gone"));
      hook = renderHook(() => useCommandMenu(""));

      expect(hook.result.current.page.id).toBe("root");
    });

    it("should have the first one on, and the first one again for other letters", () => {
      expect(on()).toBe("New text");

      press("ArrowDown", "ArrowDown");

      expect(on()).toBe("New sprite");

      type("undo");

      expect(on()).toBe("Undo");
    });

    it("should be gone through with the arrows, around the ends, and further with the page keys", () => {
      press("ArrowUp");

      expect(on()).toBe("Help");

      press("ArrowDown");

      expect(on()).toBe("New text");

      press("PageDown");

      expect(hook.result.current.active).toBe(8);

      press("PageUp", "PageUp");

      expect(hook.result.current.active).toBe(0);
    });

    it("should be pointed at", () => {
      act(() => hook.result.current.point(3));

      expect(on()).toBe("Resolution");
    });

    it("should have none on that is only near what was typed, for Enter not to do what nobody asked for", () => {
      type("rezolushun");

      expect(hook.result.current.items[0]?.title).toBe("Resolution");
      expect(hook.result.current.active).toBe(-1);

      press("Enter");

      expect(hook.result.current.depth).toBe(0);

      press("ArrowDown");

      expect(on()).toBe("Resolution");
    });

    it("should be read again when what they are of changes, with the same one on", () => {
      type("grid");
      press("ArrowDown");

      expect(on()).toBe("Grid size");

      act(() => useViewStore.getState().setGridSize(32));

      expect(on()).toBe("Grid size");
      expect(hook.result.current.items[1]?.value).toBe("32 units");
    });
  });

  describe("what is done", () => {
    it("should close the menu, and be said and noted", () => {
      type("new box");
      press("Enter");

      expect(useDialogStore.getState().menu).toBe(false);
      expect(useToolStore.getState().tool).toBe(ETextDrawKind.BOX);
      expect(useAnnounceStore.getState().done).toBe("New box");
      expect(useMenuStore.getState().used).toEqual(["command:document.new-box"]);
    });

    it("should be switched with the menu open, and be said by what it is then", () => {
      type("grid");
      press("Enter");

      expect(useViewStore.getState().options.grid).toBe(true);
      expect(useDialogStore.getState().menu).toBe(true);
      expect(hook.result.current.items[0]?.active).toBe(true);
      expect(useAnnounceStore.getState().done).toBe("Grid: On");
    });

    it("should do nothing where it cannot be done, and say why", () => {
      type("cut");
      press("Enter");

      expect(useDialogStore.getState().menu).toBe(true);
      expect(useAnnounceStore.getState().said.at(-1)?.message).toBe("Nothing is selected");
      expect(useAnnounceStore.getState().done).toBeNull();
      expect(useMenuStore.getState().used).toEqual([]);
    });

    it("should note what a value was typed for, and not the value", () => {
      type("150%");
      press("Enter");

      expect(useViewStore.getState().camera.zoom).toBe(1.5);
      expect(useMenuStore.getState().used).toEqual(["view:zoom"]);
      expect(useAnnounceStore.getState().done).toBe("Zoom: 150%");
    });

    it("should give back the dialog the menu took the place of when something was only set, and not when something was done", () => {
      act(() => useDialogStore.getState().openDialog(EDialog.EXPORT_PAWN));
      act(() => useDialogStore.getState().openMenu());
      type("server samp");
      press("Enter");

      expect(useDialogStore.getState()).toMatchObject({ menu: false, dialog: EDialog.EXPORT_PAWN });

      act(() => useDialogStore.getState().openMenu());
      type("new box");
      press("Enter");

      expect(useDialogStore.getState()).toMatchObject({ menu: false, dialog: null });
    });
  });

  describe("the levels", () => {
    it("should open one down, and go back to what was typed with the same row on", () => {
      type("resolution");
      press("Enter");

      expect(hook.result.current).toMatchObject({ depth: 1, text: "" });
      expect(hook.result.current.page.title).toBe("Resolution");
      expect(on()).toBe("1920 × 1080");

      press("Escape");

      expect(hook.result.current).toMatchObject({ depth: 0, text: "resolution" });
      expect(on()).toBe("Resolution");
    });

    it("should go back with Backspace once nothing is typed, and not before", () => {
      type("resolution");
      press("Enter");
      type("8");
      press("Backspace");

      expect(hook.result.current.depth).toBe(1);

      type("");
      press("Backspace");

      expect(hook.result.current.depth).toBe(0);

      type("");
      press("Backspace");

      expect(useDialogStore.getState().menu).toBe(true);
    });

    it("should close the menu with Escape on the first one, whatever is typed", () => {
      type("resolution");
      press("Escape");

      expect(useDialogStore.getState().menu).toBe(false);
    });

    it("should close the menu once a value is chosen, which stays once the menu is gone", () => {
      type("resolution");
      press("Enter", "ArrowUp", "Enter");

      expect(useDialogStore.getState().menu).toBe(false);

      hook.unmount();

      expect(useViewStore.getState().screen).toEqual({ width: 1366, height: 768 });
    });
  });

  describe("the values that show on the canvas", () => {
    beforeEach(() => {
      act(() => fillDocument({ id: "Speedo" }));
      type("font");
      press("Enter");
    });

    it("should be shown as they are gone through, and put back on the way out, with no step in the history", () => {
      const { history } = useDocumentStore.getState();

      expect(on()).toBe("1 · Aharoni Bold");

      press("ArrowDown", "ArrowDown");

      expect(readTextDraw().font).toBe(EFont.PRICEDOWN);
      expect(hook.result.current.chosen).toBe("property:font=1");

      press("Escape");

      expect(readTextDraw().font).toBe(EFont.SUBTITLES);
      expect(useDocumentStore.getState().history).toBe(history);
    });

    it("should be one step once one is chosen", () => {
      const steps = countSteps();
      const before = useDocumentStore.getState().history.present.state;

      press("ArrowDown", "ArrowDown", "Enter");
      hook.unmount();

      expect(readTextDraw().font).toBe(EFont.PRICEDOWN);
      expect(countSteps()).toBe(steps + 1);

      act(() => useDocumentStore.getState().undo());

      expect(useDocumentStore.getState().history.present.state).toBe(before);
    });

    it("should be put back as the menu closes from elsewhere", () => {
      press("ArrowDown");

      expect(readTextDraw().font).toBe(EFont.MENU);

      hook.unmount();

      expect(readTextDraw().font).toBe(EFont.SUBTITLES);
    });

    it.each([[window, "beforeunload"], [window, "pagehide"], [document, "visibilitychange"]])("should be put back before the window is left, %#", (target, name) => {
      const kept = vi.fn(() => readTextDraw().font);

      target.addEventListener(name, kept, { once: true });
      press("ArrowDown");

      expect(readTextDraw().font).toBe(EFont.MENU);

      act(() => void target.dispatchEvent(new Event(name, { bubbles: true })));

      expect(kept).toHaveReturnedWith(EFont.SUBTITLES);
    });

    it("should be shown as they are typed, and be as they were once what is typed is none", () => {
      press("Escape");
      type("position");
      press("Enter");

      expect(hook.result.current.active).toBe(-1);

      type("300 200");
      act(() => vi.advanceTimersToNextFrame());

      expect(readTextDraw().position).toEqual({ x: 300, y: 200 });

      type("300");
      act(() => vi.advanceTimersToNextFrame());

      expect(readTextDraw().position).toEqual({ x: 0, y: 0 });
    });
  });

  it("should take the next shortcut that is pressed, and be back on the level before", () => {
    type("shortcut undo");
    press("Enter", "Enter");

    expect(hook.result.current).toMatchObject({ depth: 2 });

    act(() => hook.result.current.press({ key: "u", code: "KeyU", ctrlKey: true, metaKey: false, altKey: false, shiftKey: false, nativeEvent: { isComposing: false }, preventDefault: vi.fn(), stopPropagation: vi.fn() } as unknown as KeyboardEvent<HTMLInputElement>));

    expect(hook.result.current.depth).toBe(1);
    expect(on()).toBe("Change Ctrl+U");
    expect(useSettingsStore.getState().settings.shortcuts).toHaveProperty([ECommand.UNDO]);
  });

  it("should leave a key that composes a letter to it", () => {
    const event = { key: "Enter", keyCode: 229, nativeEvent: { isComposing: true }, preventDefault: vi.fn() };

    act(() => hook.result.current.press(event as unknown as KeyboardEvent<HTMLInputElement>));

    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(useDialogStore.getState().menu).toBe(true);
  });
});
