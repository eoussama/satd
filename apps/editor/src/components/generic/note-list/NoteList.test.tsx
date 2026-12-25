import type { INote } from "../../../core/types/note.type.ts";

import { ESeverity } from "@satd/model";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import NoteList from "./NoteList.tsx";



const NOTES: ReadonlyArray<INote> = [
  { key: "a", severity: ESeverity.WARNING, title: "Speed", place: "Line 4", message: "The font is computed." },
  { key: "b", severity: ESeverity.ERROR, title: "Unit", place: null, message: "The game has no byte for it." },
];

describe("a list of notes", () => {
  it("should say of each how much it matters, what it is about, where it is and what there is to say", () => {
    render(<NoteList label="Issues" notes={NOTES} lines={2} picked={null} onPick={() => {}} />);

    const [first, second] = screen.getAllByRole("button");

    expect(screen.getByRole("list", { name: "Issues" })).toBeDefined();
    expect(first?.textContent).toBe("Warning: SpeedLine 4The font is computed.");
    expect(first?.title).toBe("The font is computed.");
    expect(second?.textContent).toBe("Error: UnitThe game has no byte for it.");
    expect(second?.dataset.severity).toBe("error");
  });

  it("should tell the note that is clicked, and light the one that is picked", () => {
    const onPick = vi.fn();
    const { rerender } = render(<NoteList label="Issues" notes={NOTES} lines={2} picked={null} onPick={onPick} />);

    fireEvent.click(screen.getByRole("button", { name: /Unit/ }));

    expect(onPick).toHaveBeenCalledExactlyOnceWith(NOTES[1]);

    rerender(<NoteList label="Issues" notes={NOTES} lines={2} picked="b" onPick={onPick} />);

    expect(screen.getAllByRole("button").map(button => button.getAttribute("aria-current"))).toEqual([null, "true"]);
  });

  it("should render only the notes in view of a long list, and leave room for the others", () => {
    const many = Array.from({ length: 3000 }, (_, index): INote => ({ ...NOTES[0]!, key: `${index}` }));

    render(<NoteList label="Issues" notes={many} lines={1} picked={null} onPick={() => {}} />);

    expect(screen.getAllByRole("button").length).toBeLessThan(50);
    expect(screen.getByRole("list").querySelector<HTMLElement>("[role=presentation]")?.style.height).toBe(`${3000 * 45}px`);
  });
});
