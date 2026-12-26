import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { DISTRIBUTE_IDS, ORDER_IDS } from "../../../core/consts/arrange.const.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { addSprite } from "../../../test/pointer.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ArrangeGroup from "./ArrangeGroup.tsx";



describe("a group of buttons that arrange", () => {
  beforeEach(() => {
    addSprite("a", 100, 100);
    addSprite("b", 200, 150);
    useDocumentStore.getState().select(["a"]);
  });

  it("should do what the button that is pressed is called", () => {
    render(<TooltipProvider><ArrangeGroup commands={ORDER_IDS} /></TooltipProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Bring to front" }));

    expect(useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.id)).toEqual(["b", "a"]);
  });

  it("should have its buttons disabled while they can do nothing, as spreading one is", () => {
    render(<TooltipProvider><ArrangeGroup commands={DISTRIBUTE_IDS} /></TooltipProvider>);

    expect(screen.getAllByRole("button").map(button => button.getAttribute("aria-disabled"))).toEqual(["true", "true"]);
  });
});
