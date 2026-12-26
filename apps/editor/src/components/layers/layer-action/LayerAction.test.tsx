import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "../../ui/tooltip.tsx";
import LayerAction from "./LayerAction.tsx";



describe("a mark at the end of a layer", () => {
  it("should do what it is for when it is clicked", () => {
    const onClick = vi.fn();

    render(<TooltipProvider><LayerAction action="lock" hint="Lock" shown={false} onClick={onClick}>x</LayerAction></TooltipProvider>);
    fireEvent.click(screen.getByText("x"));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it("should be there for the pointer alone, and stand out from the others when it says something of the TextDraw", () => {
    const { rerender } = render(<TooltipProvider><LayerAction action="lock" hint="Lock" shown={false} onClick={() => {}}>x</LayerAction></TooltipProvider>);

    expect(screen.getByText("x").getAttribute("aria-hidden")).toBe("true");
    expect(screen.getByText("x").hasAttribute("tabindex")).toBe(false);
    expect(screen.getByText("x").classList.contains("text-foreground")).toBe(false);

    rerender(<TooltipProvider><LayerAction action="lock" hint="Unlock" shown onClick={() => {}}>x</LayerAction></TooltipProvider>);

    expect(screen.getByText("x").classList.contains("text-foreground")).toBe(true);
  });
});
