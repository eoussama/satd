import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { takesKeys } from "../../../core/commands/shortcut.helper.ts";
import { useSheetStore } from "../../../state/sheet.state.ts";
import SheetPlace from "./SheetPlace.tsx";



describe("what has the keys for the text while it is on its way", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("should have the focus, and hand on all that is typed in it", () => {
    useSheetStore.getState().ask();
    render(<SheetPlace typed="" />);

    const field = screen.getByRole("textbox", { name: "Text of the document" });

    expect(document.activeElement).toBe(field);
    expect(takesKeys(field)).toBe(true);

    fireEvent.change(field, { target: { value: "box {" } });

    expect(useSheetStore.getState().asked).toBe("box {");
  });

  it("should hand on where the caret is in it", () => {
    useSheetStore.getState().ask("box {}");
    render(<SheetPlace typed="box {}" />);

    const field = screen.getByRole<HTMLTextAreaElement>("textbox");

    field.setSelectionRange(5, 5);
    fireEvent.select(field);

    expect(useSheetStore.getState()).toMatchObject({ asked: "box {}", behind: 1 });

    act(() => useSheetStore.getState().answer());
    field.setSelectionRange(1, 1);
    fireEvent.select(field);

    expect(useSheetStore.getState().asked).toBeNull();
  });

  it("should give the keys to the canvas on Escape, and have the text take none as it arrives", () => {
    document.body.append(Object.assign(document.createElement("div"), { tabIndex: 0 }));
    document.body.lastElementChild!.setAttribute("data-slot", "canvas");
    useSheetStore.getState().ask("box");
    render(<SheetPlace typed="box" />);
    act(() => void fireEvent.keyDown(screen.getByRole("textbox"), { key: "Escape" }));

    expect(document.activeElement).toBe(document.querySelector("[data-slot=canvas]"));
    expect(useSheetStore.getState().asked).toBeNull();
  });

  it("should not give up as the text takes its place, nor for the button that tries again to load it", () => {
    useSheetStore.getState().ask("box");
    render(
      <div data-area="sheet">
        <SheetPlace typed="box" />
        <button type="button">Try again</button>
      </div>,
    );
    fireEvent.blur(screen.getByRole("textbox"));
    act(() => screen.getByRole("button").focus());

    expect(useSheetStore.getState().asked).toBe("box");
  });
});
