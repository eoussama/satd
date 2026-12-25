import type { JSX } from "react";

import type { IShortcutQuery } from "../../../core/types/shortcut.type.ts";

import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { TooltipProvider } from "../../ui/tooltip.tsx";
import ShortcutSearch from "./ShortcutSearch.tsx";



let searched: IShortcutQuery = { text: "", shortcut: null };

/**
 * @description
 * Hold what is searched for, as the list of shortcuts does, and remember it for the test
 *
 * @returns The rendered field
 */
function Subject(): JSX.Element {
  const [query, setQuery] = useState<IShortcutQuery>({ text: "", shortcut: null });

  searched = query;

  return (
    <TooltipProvider>
      <ShortcutSearch query={query} onChange={setQuery} />
    </TooltipProvider>
  );
}

/**
 * @description
 * Find the field of the search
 *
 * @returns The field
 */
function field(): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>("textbox");
}

describe("the search of the list of shortcuts", () => {
  it("should search for what is typed, in what the commands are called", () => {
    render(<Subject />);
    fireEvent.change(field(), { target: { value: "zoom" } });

    expect(field().getAttribute("aria-label")).toBe("Search commands");
    expect(searched).toEqual({ text: "zoom", shortcut: null });
  });

  it("should leave the keys typed in it alone while it searches by name", () => {
    render(<Subject />);

    expect(fireEvent.keyDown(field(), { key: "z", code: "KeyZ", ctrlKey: true })).toBe(true);
    expect(searched.shortcut).toBeNull();
  });

  it("should clear a name that was typed on Escape and keep the key to itself, and leave the next Escape to what it is in", () => {
    const heard: Array<string> = [];

    /**
     * @description
     * Take note of a key the field let through
     *
     * @param event - The key press
     */
    const onKeyDown = (event: KeyboardEvent): void => {
      heard.push(event.key);
    };

    document.addEventListener("keydown", onKeyDown);
    render(<Subject />);
    fireEvent.change(field(), { target: { value: "zoom" } });

    expect(fireEvent.keyDown(field(), { key: "Escape", code: "Escape" })).toBe(false);
    expect(searched).toEqual({ text: "", shortcut: null });
    expect(heard).toEqual([]);

    expect(fireEvent.keyDown(field(), { key: "Escape", code: "Escape" })).toBe(true);
    expect(heard).toEqual(["Escape"]);

    document.removeEventListener("keydown", onKeyDown);
  });

  it("should take a shortcut once its button is pressed, and show the one that is pressed", () => {
    render(<Subject />);
    fireEvent.click(screen.getByRole("button", { name: "Search by pressing a shortcut" }));

    expect(screen.getByRole("button", { name: "Search by pressing a shortcut" }).getAttribute("aria-pressed")).toBe("true");
    expect(field().getAttribute("aria-label")).toBe("Search by shortcut");
    expect(field().placeholder).toBe("Press a shortcut");
    expect(document.activeElement).toBe(field());
    expect(fireEvent.keyDown(field(), { key: "z", code: "KeyZ", ctrlKey: true })).toBe(false);
    expect(searched).toEqual({ text: "", shortcut: { mod: true, alt: false, shift: false, key: "z" } });
    expect(field().value).toBe("Ctrl+Z");
  });

  it("should start the search anew when it goes from one way to the other", () => {
    render(<Subject />);
    fireEvent.change(field(), { target: { value: "zoom" } });
    fireEvent.click(screen.getByRole("button", { name: "Search by pressing a shortcut" }));

    expect(searched).toEqual({ text: "", shortcut: null });

    fireEvent.keyDown(field(), { key: "z", code: "KeyZ", ctrlKey: true });
    fireEvent.click(screen.getByRole("button", { name: "Search by pressing a shortcut" }));

    expect(searched).toEqual({ text: "", shortcut: null });
    expect(field().getAttribute("aria-label")).toBe("Search commands");
  });

  it("should clear the shortcut on Escape, and go back to typing on the next", () => {
    render(<Subject />);
    fireEvent.click(screen.getByRole("button", { name: "Search by pressing a shortcut" }));
    fireEvent.keyDown(field(), { key: "z", code: "KeyZ", ctrlKey: true });
    fireEvent.keyDown(field(), { key: "Escape", code: "Escape" });

    expect(searched.shortcut).toBeNull();
    expect(field().getAttribute("aria-label")).toBe("Search by shortcut");

    fireEvent.keyDown(field(), { key: "Escape", code: "Escape" });

    expect(field().getAttribute("aria-label")).toBe("Search commands");
  });

  it("should leave Tab to the browser while it takes shortcuts, and wait while only a modifier is held", () => {
    render(<Subject />);
    fireEvent.click(screen.getByRole("button", { name: "Search by pressing a shortcut" }));

    expect(fireEvent.keyDown(field(), { key: "Tab", code: "Tab" })).toBe(true);
    expect(fireEvent.keyDown(field(), { key: "Shift", code: "ShiftLeft", shiftKey: true })).toBe(false);
    expect(searched.shortcut).toBeNull();
  });

  it("should offer to clear the search only while something is searched for", () => {
    render(<Subject />);

    expect(screen.queryByRole("button", { name: "Clear the search" })).toBeNull();

    fireEvent.change(field(), { target: { value: "zoom" } });
    fireEvent.click(screen.getByRole("button", { name: "Clear the search" }));

    expect(searched).toEqual({ text: "", shortcut: null });
    expect(field().value).toBe("");
    expect(document.activeElement).toBe(field());
  });
});
