import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { EPanel } from "../../../core/enums/panel.enum.ts";
import { watchText } from "../../../core/sheet/engine.helper.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import SheetPanel from "./SheetPanel.tsx";



let stop: () => void;

describe("the panel of the text", () => {
  beforeEach(() => {
    stop = watchText();
  });

  afterEach(() => {
    stop();
  });

  it("should show nothing while it is collapsed, which it is to start with", () => {
    render(<TooltipProvider><SheetPanel /></TooltipProvider>);

    expect(screen.queryByRole("complementary")).toBeNull();
  });

  it("should show the document as text once it is opened, with the ways to take it out", async () => {
    render(<TooltipProvider><SheetPanel /></TooltipProvider>);
    act(() => useSettingsStore.getState().togglePanel(EPanel.SHEET));

    expect(screen.getByRole("complementary", { name: "Text" })).toBeDefined();
    expect(screen.getAllByRole("button").map(button => button.getAttribute("aria-label"))).toEqual(["Copy as text", "Save as text", "Toggle text panel"]);

    const field = await screen.findByRole("textbox", { name: "Text of the document" });

    await waitFor(() => expect(field.textContent).toContain("@name \"Untitled\";"));
    expect(screen.getByRole("status").textContent).toBe("No problems");
  });
});
