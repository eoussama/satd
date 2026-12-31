import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import OptionMore from "./OptionMore.tsx";



describe("the options that are put away", () => {
  it("should show once their button is pressed, and hide again", () => {
    render(<OptionMore initially={false}><p>Line endings</p></OptionMore>);

    const button = screen.getByRole("button", { name: "More" });

    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("Line endings")).toBeNull();

    fireEvent.click(button);

    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(button.getAttribute("aria-controls") ?? "")?.textContent).toBe("Line endings");

    fireEvent.click(button);

    expect(screen.queryByText("Line endings")).toBeNull();
  });

  it("should be brought into view as they are asked for, and not as they show from the start", () => {
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => {});

    render(<OptionMore initially><p>Line endings</p></OptionMore>);

    expect(screen.getByText("Line endings")).toBeDefined();
    expect(scroll).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "More" }));
    expect(scroll).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "More" }));
    expect(scroll).toHaveBeenCalledOnce();
    expect(scroll.mock.contexts[0]).toBe(screen.getByText("Line endings").parentElement);
    scroll.mockRestore();
  });
});
