import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { takesKeys } from "../../../core/commands/shortcut.helper.ts";
import { EAway } from "../../../core/enums/away.enum.ts";
import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { goOnHere, saveLeftover } from "../../../core/project/handover.helper.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useTabsStore } from "../../../state/tabs.state.ts";
import AwayNotice from "./AwayNotice.tsx";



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
    render(<AwayNotice />);

    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("should say that the project is open elsewhere, and offer to go on here", () => {
    render(<AwayNotice />);
    act(() => useProjectStore.getState().leave(EAway.ELSEWHERE));

    expect(screen.getByRole("alertdialog", { name: "Untitled is open in another window" }).textContent).toContain("One window edits a project at a time");
    expect(buttons()).toEqual(["New project", "Go on here"]);

    fireEvent.click(screen.getByRole("button", { name: "Go on here" }));

    expect(goOnHere).toHaveBeenCalledOnce();
  });

  it("should say what became of the changes made here when the project was taken over", () => {
    render(<AwayNotice />);
    act(() => useProjectStore.getState().leave(EAway.TAKEN));

    expect(screen.getByRole("alertdialog", { name: "Untitled is open in another window now" }).textContent).toContain("with every change made here");
  });

  it("should offer a file for changes that are only here", () => {
    render(<AwayNotice />);
    act(() => useProjectStore.getState().leave(EAway.UNKEPT));

    expect(buttons()).toEqual(["Go on without them", "Save to a file"]);

    fireEvent.click(screen.getByRole("button", { name: "Save to a file" }));
    expect(saveLeftover).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Go on without them" }));
    expect(goOnHere).toHaveBeenCalledOnce();
  });

  it("should offer to close the tab while other projects are open, and leave the keys that go to them alone", () => {
    const [on] = useTabsStore.getState().tabs;

    render(<AwayNotice />);
    act(() => {
      useTabsStore.getState().arrange([on!, { ...on!, id: "other", isNew: true }]);
      useProjectStore.getState().leave(EAway.TAKEN);
    });

    expect(buttons()).toEqual(["Close tab", "Go on here"]);
    expect(takesKeys(screen.getByRole("alertdialog"))).toBe(false);
    expect(document.activeElement?.textContent).toBe("Go on here");
  });

  it("should offer to unpin a pinned tab and close it, which nothing closes otherwise", async () => {
    const [on] = useTabsStore.getState().tabs;

    render(<AwayNotice />);
    act(() => {
      useTabsStore.getState().arrange([{ ...on!, isPinned: true }, { ...on!, id: "other", isNew: true }]);
      useProjectStore.getState().leave(EAway.TAKEN);
    });
    fireEvent.click(screen.getByRole("button", { name: "Unpin and close tab" }));

    await vi.waitFor(() => expect(useTabsStore.getState().tabs.map(tab => tab.id)).toEqual(["other"]));
  });

  it("should close what was open over the project", () => {
    render(<AwayNotice />);
    useDialogStore.getState().openDialog(EDialog.EXPORT_PAWN);
    act(() => useProjectStore.getState().leave(EAway.TAKEN));

    expect(useDialogStore.getState().dialog).toBeNull();
  });

  it("should not close by the Escape key, and be gone once a new project is started", async () => {
    render(<AwayNotice />);
    act(() => useProjectStore.getState().leave(EAway.TAKEN));
    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });

    expect(useProjectStore.getState().away).toBe(EAway.TAKEN);

    fireEvent.click(screen.getByRole("button", { name: "New project" }));

    await vi.waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());

    expect(useProjectStore.getState().away).toBeNull();
  });
});
