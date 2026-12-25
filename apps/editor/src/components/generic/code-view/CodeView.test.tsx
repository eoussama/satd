import { ESeverity } from "@satd/model";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createCode } from "../../../core/code/code.helper.ts";
import { CODE_BLOCK_LINES } from "../../../core/consts/code.const.ts";
import CodeView from "./CodeView.tsx";



const CODE = createCode(Array.from({ length: 200 }, (_, index) => `f(${index});\n`).join(""));

/**
 * @description
 * Give the view the height of ten lines, which the test environment gives nothing
 *
 * @returns The view
 */
function measure(): HTMLElement {
  const view = screen.getByRole("region", { name: "Pawn code" });

  Object.defineProperty(view, "clientHeight", { value: 180, configurable: true });

  return view;
}

describe("the view of code", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should show all of the code under its name, and be reached with the keyboard", () => {
    render(<CodeView label="Pawn code" code={CODE} />);

    const view = screen.getByRole("region", { name: "Pawn code" });

    expect([...view.querySelectorAll("pre")].map(block => block.textContent).join("")).toBe(CODE.source);
    expect(view.tabIndex).toBe(0);
    expect(view.querySelector("[data-slot=code-range]")).toBeNull();
  });

  it("should mark each line something is said of once, in the block it is in", () => {
    const line = CODE_BLOCK_LINES + 2;

    // A browser that cannot tell what is near the view shows all of it.
    vi.stubGlobal("IntersectionObserver", undefined);
    render(<CodeView label="Pawn code" code={CODE} marks={[{ line, severity: ESeverity.ERROR, title: "Something" }]} />);

    const marks = [...screen.getByRole("region", { name: "Pawn code" }).querySelectorAll<HTMLElement>("[data-slot=code-mark]")];

    expect(marks.map(mark => [mark.title, mark.style.top])).toEqual([["Something", "36px"]]);
    expect(marks[0]?.closest("[data-slot=code-block]")?.textContent.startsWith(`${CODE_BLOCK_LINES + 1}\n`)).toBe(true);
  });

  it("should light some lines and bring them into view, with some of what is before them", () => {
    const { rerender } = render(<CodeView label="Pawn code" code={CODE} />);
    const view = measure();

    rerender(<CodeView label="Pawn code" code={CODE} range={{ start: 100, end: 104 }} />);

    expect(view.querySelector<HTMLElement>("[data-slot=code-range]")?.style).toMatchObject({ top: `${8 + 100 * 18}px`, height: "72px" });
    expect(view.scrollTop).toBe(8 + 100 * 18 - 45);
  });

  it("should leave lines that show where they are, and bring them back once they were scrolled away and are asked for again", () => {
    const { rerender } = render(<CodeView label="Pawn code" code={CODE} />);
    const view = measure();

    rerender(<CodeView label="Pawn code" code={CODE} range={{ start: 3, end: 5 }} />);

    expect(view.scrollTop).toBe(0);

    view.scrollTop = 900;
    rerender(<CodeView label="Pawn code" code={CODE} range={{ start: 3, end: 5 }} />);

    expect(view.scrollTop).toBe(8 + 3 * 18 - 45);
  });

  it("should select the code alone with the shortcut that selects everything", () => {
    render(<CodeView label="Pawn code" code={CODE} />);

    const view = screen.getByRole("region", { name: "Pawn code" });

    expect(fireEvent.keyDown(view, { key: "b", ctrlKey: true })).toBe(true);
    expect(fireEvent.keyDown(view, { key: "a" })).toBe(true);
    expect(fireEvent.keyDown(view, { key: "a", ctrlKey: true })).toBe(false);

    const selection = window.getSelection();

    expect(selection?.anchorNode).toBe(view.querySelector("[data-slot=code-block]")?.parentElement);
    expect(selection?.isCollapsed).toBe(false);
  });

  it("should leave the keys to a field that lies over the code", () => {
    render(<CodeView label="Pawn code" code={CODE}><textarea aria-label="Code" /></CodeView>);

    expect(screen.getByRole("region", { name: "Pawn code" }).tabIndex).toBe(-1);
    expect(screen.getByRole("region", { name: "Pawn code" }).querySelector("div")?.style.paddingBottom).toBe("26px");
    expect(fireEvent.keyDown(screen.getByRole("textbox", { name: "Code" }), { key: "a", ctrlKey: true })).toBe(true);
  });
});
