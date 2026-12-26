import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TooltipProvider } from "../../ui/tooltip.tsx";
import ClickMark from "./ClickMark.tsx";



describe("the mark of what players can click", () => {
  it("should be hidden from a screen reader, which is told by the row, and be no mark that is pressed", () => {
    const { container } = render(<TooltipProvider><ClickMark /></TooltipProvider>);
    const mark = container.querySelector("[data-slot=click-mark]")!;

    expect(mark.getAttribute("aria-hidden")).toBe("true");
    expect(mark.hasAttribute("data-row-action")).toBe(false);
  });
});
