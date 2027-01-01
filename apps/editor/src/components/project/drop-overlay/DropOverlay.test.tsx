import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import DropOverlay from "./DropOverlay.tsx";



describe("the drop overlay", () => {
  it("should show nothing while no file is dragged", () => {
    render(<DropOverlay dragging={false} />);

    expect(document.querySelector("[data-slot=drop-overlay]")).toBeNull();
  });

  it("should say what can be dropped, and what dropping each does", () => {
    render(<DropOverlay dragging />);

    expect(screen.getByRole("status").textContent).toContain("Drop project files, prefabs, a script, a picture or your game folder");
    expect(screen.getByRole("status").textContent).toContain("opens on a tab of its own, beside what is open. Prefabs are added to yours.");
    expect(screen.getByRole("status").textContent).toContain("A game folder is read here, and nothing of it leaves this computer.");
  });

  it("should take no pointer, so that the drop lands on the window", () => {
    render(<DropOverlay dragging />);

    expect(screen.getByRole("status").className).toContain("pointer-events-none");
  });
});
