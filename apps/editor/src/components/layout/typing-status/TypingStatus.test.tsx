import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useTypingStore } from "../../../state/typing.state.ts";
import TypingStatus from "./TypingStatus.tsx";



describe("what the status bar says while a text is typed on the canvas", () => {
  it("should be nothing while none is", () => {
    const { container } = render(<TypingStatus />);

    expect(container.innerHTML).toBe("");
  });

  it("should be what it is told, all of it to be read by pointing at it where it is cut", () => {
    render(<TypingStatus />);

    act(() => useTypingStore.getState().tell({ first: "~r~ makes what comes after it red.", more: "Backspace selects it." }));

    expect(screen.getByTitle("~r~ makes what comes after it red.").textContent).toBe("~r~ makes what comes after it red.");
    expect(screen.getByText("Backspace selects it.")).toBeDefined();

    act(() => useTypingStore.getState().tell(null));

    expect(screen.queryByText("Backspace selects it.")).toBeNull();
  });
});
