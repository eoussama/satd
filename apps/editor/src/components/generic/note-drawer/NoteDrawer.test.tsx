import type { INote } from "../../../core/types/note.type.ts";

import { ESeverity } from "@satd/model";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import NoteDrawer from "./NoteDrawer.tsx";



const NOTES: ReadonlyArray<INote> = [
  { key: "a", severity: ESeverity.WARNING, title: "Clock", place: null, message: "It is exported as my_clock." },
  { key: "b", severity: ESeverity.ERROR, title: "Logo", place: null, message: "It is left out." },
];

describe("the bar with what there is to say of some code", () => {
  it("should be one line when there is nothing to say, and say that", () => {
    render(<NoteDrawer label="Notes" listLabel="What is wrong" said="All is well" notes={[]} picked={null} onPick={() => {}} />);

    expect(screen.getByRole("status").textContent).toBe("All is well");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "All is well" }).disabled).toBe(true);
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("should list the notes under it, tell of the one that is clicked, and mark the one that is picked", () => {
    const onPick = vi.fn();

    render(<NoteDrawer label="Notes" listLabel="What is wrong" said="2 notes" notes={NOTES} picked="b" onPick={onPick} />);
    fireEvent.click(screen.getByRole("button", { name: /Clock/ }));

    expect(onPick).toHaveBeenCalledWith(NOTES[0]);
    expect(screen.getByRole("list", { name: "What is wrong" })).toBeDefined();
    expect(screen.getByRole("button", { name: /Logo/ }).getAttribute("aria-current")).toBe("true");
  });

  it("should put the list away and bring it back with a click on the bar, whatever else stands on it", () => {
    render(<NoteDrawer label="Notes" listLabel="What is wrong" said="2 notes" notes={NOTES} picked={null} onPick={() => {}}><i>behind</i></NoteDrawer>);

    const bar = screen.getByRole("button", { name: /^2 notes/ });

    expect(bar.textContent).toBe("2 notesbehind");

    fireEvent.click(bar);

    expect(screen.queryByRole("list")).toBeNull();
    expect(bar.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(bar);

    expect(screen.getByRole("list")).toBeDefined();
  });
});
