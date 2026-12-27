import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { EAlignTarget } from "../../../core/enums/align-target.enum.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { addSprite } from "../../../test/pointer.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ArrangeBar from "./ArrangeBar.tsx";



/**
 * @description
 * Read where each TextDraw is across the screen
 *
 * @returns The positions, in the order of the document
 */
function across(): Array<number> {
  return useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.position.x);
}

describe("the arrange bar", () => {
  beforeEach(() => {
    useViewStore.setState({ screen: { width: 640, height: 448 } });
    addSprite("a", 100, 100);
    addSprite("b", 200, 150);
    addSprite("c", 400, 200);
    useDocumentStore.getState().select(["a", "b", "c"]);
    render(<TooltipProvider><ArrangeBar /></TooltipProvider>);
  });

  it("should have a button for every way to arrange, under the name of its command", () => {
    expect(screen.getByRole("group", { name: "Arrange" })).toBeDefined();
    expect(screen.getAllByRole("button").map(button => button.getAttribute("aria-label"))).toEqual([
      "Align left",
      "Align center",
      "Align right",
      "Align top",
      "Align middle",
      "Align bottom",
      "Distribute horizontally",
      "Distribute vertically",
      "Align to the screen",
      "Bring to front",
      "Bring forward",
      "Send backward",
      "Send to back",
      "Flip horizontally",
      "Flip vertically",
    ]);
  });

  it("should align against the selection, and against the screen once that is pressed", () => {
    fireEvent.click(screen.getByRole("button", { name: "Align left" }));

    expect(across()).toEqual([100, 100, 100]);

    fireEvent.click(screen.getByRole("button", { name: "Align to the screen" }));

    expect(screen.getByRole("button", { name: "Align to the screen" }).getAttribute("aria-pressed")).toBe("true");
    expect(useSettingsStore.getState().settings.canvas.alignTo).toBe(EAlignTarget.SCREEN);

    fireEvent.click(screen.getByRole("button", { name: "Align left" }));

    expect(across()).toEqual([0, 0, 0]);
  });

  it("should have distributing disabled while two are selected, which are spread already", () => {
    expect(screen.getByRole("button", { name: "Distribute horizontally" }).getAttribute("aria-disabled")).not.toBe("true");

    act(() => useDocumentStore.getState().select(["a", "b"]));

    expect(screen.getByRole("button", { name: "Distribute horizontally" }).getAttribute("aria-disabled")).toBe("true");
  });
});
