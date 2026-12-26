import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EAway } from "../../../core/enums/away.enum.ts";
import { goOnHere, saveLeftover } from "../../../core/project/handover.helper.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import AwayDialog from "./AwayDialog.tsx";



vi.mock("../../../core/project/handover.helper.ts", () => ({ goOnHere: vi.fn(async () => {}), saveLeftover: vi.fn(async () => {}) }));

/**
 * @description
 * Read what the buttons of the dialog say
 *
 * @returns What each says, in order
 */
function buttons(): Array<string | null> {
  return screen.getAllByRole("button").map(button => button.textContent);
}

describe("what lies over a project another window has", () => {
  beforeEach(() => vi.clearAllMocks());

  it("should not be there while this window edits its project", () => {
    render(<AwayDialog />);

    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("should say that the project is open elsewhere, and offer to go on here", () => {
    render(<AwayDialog />);
    act(() => useProjectStore.getState().leave(EAway.ELSEWHERE));

    expect(screen.getByRole("alertdialog", { name: "Untitled is open in another window" }).textContent).toContain("One window edits a project at a time");
    expect(buttons()).toEqual(["New project", "Go on here"]);

    fireEvent.click(screen.getByRole("button", { name: "Go on here" }));

    expect(goOnHere).toHaveBeenCalledOnce();
  });

  it("should say what became of the changes made here when the project was taken over", () => {
    render(<AwayDialog />);
    act(() => useProjectStore.getState().leave(EAway.TAKEN));

    expect(screen.getByRole("alertdialog", { name: "Untitled is open in another window now" }).textContent).toContain("with every change made here");
  });

  it("should offer a file for changes that are only here", () => {
    render(<AwayDialog />);
    act(() => useProjectStore.getState().leave(EAway.UNKEPT));

    expect(buttons()).toEqual(["Go on without them", "Save to a file"]);

    fireEvent.click(screen.getByRole("button", { name: "Save to a file" }));
    expect(saveLeftover).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Go on without them" }));
    expect(goOnHere).toHaveBeenCalledOnce();
  });

  it("should not close by the Escape key, and be gone once a new project is started", async () => {
    render(<AwayDialog />);
    act(() => useProjectStore.getState().leave(EAway.TAKEN));
    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });

    expect(useProjectStore.getState().away).toBe(EAway.TAKEN);

    fireEvent.click(screen.getByRole("button", { name: "New project" }));

    expect(useProjectStore.getState().away).toBeNull();
    await vi.waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });
});
