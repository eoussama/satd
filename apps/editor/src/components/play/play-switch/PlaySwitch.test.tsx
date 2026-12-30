import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "../../ui/tooltip.tsx";
import PlaySwitch from "./PlaySwitch.tsx";



describe("the switch of the preview", () => {
  it("should be called by its words, say what it does, and tell of being switched", () => {
    const onChange = vi.fn();

    render(<TooltipProvider><PlaySwitch label="Selecting" hint="As after SelectTextDraw" checked onChange={onChange} /></TooltipProvider>);

    const control = screen.getByRole("switch", { name: "Selecting", description: "As after SelectTextDraw" });

    expect(control.getAttribute("aria-checked")).toBe("true");

    fireEvent.click(control);

    expect(onChange.mock.calls.map(([isOn]) => isOn as boolean)).toEqual([false]);

    fireEvent.click(screen.getByText("Selecting"));

    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("should be pressed with Enter, and leave Enter with Control or Command to the shortcut that closes the preview", () => {
    const onChange = vi.fn();

    render(<TooltipProvider><PlaySwitch label="Selecting" hint="As after SelectTextDraw" checked onChange={onChange} /></TooltipProvider>);

    const control = screen.getByRole("switch", { name: "Selecting" });

    fireEvent.keyDown(control, { key: "Enter", ctrlKey: true });
    fireEvent.keyDown(control, { key: "Enter", metaKey: true });

    expect(onChange).not.toHaveBeenCalled();

    fireEvent.keyDown(control, { key: "Enter" });

    expect(onChange).toHaveBeenCalledOnce();
  });
});
