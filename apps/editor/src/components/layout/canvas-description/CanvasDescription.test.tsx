import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../../state/document.state.ts";
import { addSprite } from "../../../test/pointer.ts";
import CanvasDescription from "./CanvasDescription.tsx";



describe("the description of the canvas", () => {
  it("should say what is on the canvas, and which key chooses something while nothing is selected", () => {
    addSprite("a", 10, 20);
    useDocumentStore.getState().select([]);
    render(<CanvasDescription id="told" />);

    expect(screen.getByText(/with 1 TextDraw\./).id).toBe("told");
    expect(document.getElementById("told")?.textContent).toMatch(/Nothing is selected\. N selects the next one\.$/);

    act(() => useDocumentStore.getState().select(["a"]));

    expect(document.getElementById("told")?.textContent).toMatch(/a is selected: sprite, .*at 10, 20, 100 × 100\.$/);
  });

  it("should name no key while there is nothing to choose", () => {
    render(<CanvasDescription id="told" />);

    expect(document.getElementById("told")?.textContent).toMatch(/with nothing on it\.$/);
  });
});
