import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import LoadFailure from "./LoadFailure.tsx";



describe("what stands for a part that could not be loaded", () => {
  it("should say what is missing, and try again when asked to", () => {
    const onRetry = vi.fn();

    render(<LoadFailure what="The text" onRetry={onRetry} />);

    expect(screen.getByRole("alert").textContent).toContain("The text could not be loaded.");

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(onRetry).toHaveBeenCalledOnce();
  });
});
