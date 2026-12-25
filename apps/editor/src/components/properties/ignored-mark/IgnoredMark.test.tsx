import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TooltipProvider } from "../../ui/tooltip.tsx";
import IgnoredMark from "./IgnoredMark.tsx";



describe("the ignored mark", () => {
  it("should say in its name what the game ignores, and why", () => {
    render(<IgnoredMark subject="Letter size" reason="A sprite does not read the letter size." />);

    expect(screen.getByRole("button").getAttribute("aria-label")).toBe("Letter size: ignored by the game. A sprite does not read the letter size.");
  });

  it("should say so in a tooltip too, for whoever points at it or reaches it with the keyboard", async () => {
    render(<TooltipProvider delay={0}><IgnoredMark subject="Box color" reason="The box is off." /></TooltipProvider>);
    fireEvent.focus(screen.getByRole("button"));

    expect(await screen.findByText("Ignored by the game")).toBeDefined();
    expect(screen.getByText("The box is off.")).toBeDefined();
  });

  it("should do nothing when it is clicked: it only says something", () => {
    render(<form onSubmit={() => expect.unreachable()}><IgnoredMark subject="Box color" reason="The box is off." /></form>);

    expect(screen.getByRole("button").getAttribute("type")).toBe("button");
  });
});
