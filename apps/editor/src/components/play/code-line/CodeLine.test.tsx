import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "../../ui/tooltip.tsx";
import CodeLine from "./CodeLine.tsx";



describe("a line of code among words", () => {
  afterEach(() => void vi.unstubAllGlobals());

  it("should show the code and copy it", async () => {
    const writeText = vi.fn(async () => Promise.resolve());

    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    render(<TooltipProvider><CodeLine code="SelectTextDraw(playerid, 0xFF);" label="Copy the line" said="Copied" /></TooltipProvider>);

    expect(screen.getByText("SelectTextDraw(playerid, 0xFF);").tagName).toBe("CODE");

    fireEvent.click(screen.getByRole("button", { name: "Copy the line" }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith("SelectTextDraw(playerid, 0xFF);"));
  });
});
