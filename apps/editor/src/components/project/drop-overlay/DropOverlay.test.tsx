import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import DropOverlay from "./DropOverlay.tsx";



describe("the drop overlay", () => {
  it("should show nothing while no file is dragged", () => {
    render(<DropOverlay dragging={false} />);

    expect(document.querySelector("[data-slot=drop-overlay]")).toBeNull();
  });

  it("should say that the file can be dropped, and what dropping it does", () => {
    render(<DropOverlay dragging />);

    expect(screen.getByRole("status").textContent).toContain("Drop a project file to open it");
    expect(screen.getByRole("status").textContent).toContain("The one you are editing stays in this browser.");
  });

  it("should take no pointer, so that the drop lands on the window", () => {
    render(<DropOverlay dragging />);

    expect(screen.getByRole("status").className).toContain("pointer-events-none");
  });
});
