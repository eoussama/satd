import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { REPEAT_PART } from "../../../core/consts/part.const.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { editNest } from "../../../test/groups.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import RepeatTool from "../repeat-tool/RepeatTool.tsx";
import RepeatButton from "./RepeatButton.tsx";



/**
 * @description
 * Find the button
 *
 * @returns The button
 */
function button(): HTMLElement {
  return screen.getByRole("button", { name: "Repeat in a grid", hidden: true });
}

/**
 * @description
 * Click the button as somebody does with a pointer, which goes down first and takes the keys there
 *
 * @param detail - How many clicks have come one right after the other
 */
function click(detail: number = 1): void {
  fireEvent.pointerDown(button(), { button: 0, isPrimary: true });
  act(() => button().focus());
  fireEvent.click(button(), { detail });
}

/**
 * @description
 * Count what the document has now
 *
 * @returns How many TextDraws there are
 */
function count(): number {
  return useDocumentStore.getState().history.present.state.textdraws.length;
}

describe("the button that repeats what is selected in a grid", () => {
  beforeAll(async () => {
    await REPEAT_PART.load();
  });

  beforeEach(() => {
    editNest("a");
    useDocumentStore.getState().select(["a"]);
    render(
      <TooltipProvider>
        <main data-area="stage"><div data-slot="canvas" tabIndex={0} /></main>
        <RepeatButton />
        <RepeatTool />
      </TooltipProvider>,
    );
  });

  it("should leave the keys to the numbers with the second press of a double click", () => {
    expect(fireEvent.mouseDown(button(), { detail: 1 })).toBe(true);
    expect(fireEvent.mouseDown(button(), { detail: 2 })).toBe(false);
  });

  it("should ask for the numbers of a grid, and say that it does while they are asked for", () => {
    expect(button().getAttribute("aria-expanded")).toBe("false");
    click();

    expect(screen.getByRole("dialog", { name: "Repeat in a grid" })).toBeDefined();
    expect(button().getAttribute("aria-expanded")).toBe("true");
    expect(count()).toBe(12);
  });

  it("should keep the grid that is open with the next click, as one step, and begin no other", () => {
    click();
    click();

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button().getAttribute("aria-expanded")).toBe("false");
    expect(count()).toBe(12);

    act(() => useDocumentStore.getState().undo());
    expect(count()).toBe(1);
  });

  it("should leave open with the second click of a double click what the first has opened", () => {
    click();
    click(2);

    expect(screen.getByRole("dialog", { name: "Repeat in a grid" })).toBeDefined();
  });

  it("should do nothing while nothing is selected", () => {
    act(() => useDocumentStore.getState().select([]));
    click();

    expect(button().getAttribute("aria-disabled")).toBe("true");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
