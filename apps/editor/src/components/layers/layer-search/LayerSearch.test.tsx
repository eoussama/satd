import type { TNullable } from "@eoussama/core";

import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useLayersStore } from "../../../state/layers.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import LayerSearch from "./LayerSearch.tsx";



/**
 * @description
 * Render the search with a canvas beside it to leave it for
 *
 * @param search - What is searched for
 * @param found - How many are found
 * @returns The field, and what it tells
 */
function show(search: string = "", found: TNullable<number> = null): { field: HTMLInputElement; onSearch: ReturnType<typeof vi.fn>; onEnter: ReturnType<typeof vi.fn> } {
  const onSearch = vi.fn();
  const onEnter = vi.fn();

  render(
    <TooltipProvider>
      <div data-slot="canvas" data-testid="canvas" tabIndex={0} />
      <LayerSearch search={search} found={found} onSearch={onSearch} onEnter={onEnter} />
    </TooltipProvider>,
  );

  const field = screen.getByRole<HTMLInputElement>("searchbox", { name: "Find a layer" });

  act(() => field.focus());

  return { field, onSearch, onEnter };
}

describe("the search over the layers", () => {
  it("should be a field that says what it is for, with no number and no cross while it is empty", () => {
    const { field } = show();

    expect(field.placeholder).toBe("Find a layer");
    expect(screen.queryByRole("button", { name: "Clear the search" })).toBeNull();
    expect(document.querySelector("[data-slot=layer-found]")).toBeNull();
  });

  it("should tell what is typed", () => {
    const { field, onSearch } = show();

    fireEvent.change(field, { target: { value: "buy" } });

    expect(onSearch).toHaveBeenCalledExactlyOnceWith("buy");
  });

  it("should show how many are found, and say it in words to a screen reader", () => {
    show("buy", 3);

    expect(document.querySelector("[data-slot=layer-found]")?.textContent).toBe("3");
    expect(screen.getByText("3 layers are found")).toBeDefined();
  });

  it("should say so when there is one, and when there is none", () => {
    show("buy", 1);

    expect(screen.getByText("1 layer is found")).toBeDefined();
  });

  it("should be emptied with its cross, and keep the keys", () => {
    const { field, onSearch } = show("buy", 0);

    expect(screen.getByText("No layer is found")).toBeDefined();

    act(() => screen.getByRole("button", { name: "Clear the search" }).focus());
    fireEvent.click(screen.getByRole("button", { name: "Clear the search" }));

    expect(onSearch).toHaveBeenCalledExactlyOnceWith("");
    expect(document.activeElement).toBe(field);
  });

  it("should be emptied with Escape, and left for the canvas once it is empty", () => {
    const { field, onSearch } = show("buy", 3);

    fireEvent.keyDown(field, { key: "Escape" });

    expect(onSearch).toHaveBeenCalledExactlyOnceWith("");
    expect(document.activeElement).toBe(field);
  });

  it("should be left with Escape while it is empty", () => {
    const { field, onSearch } = show();

    fireEvent.keyDown(field, { key: "Escape" });

    expect(onSearch).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(screen.getByTestId("canvas"));
  });

  it("should go to the list with an arrow down, and select in it with Enter once something is searched for", () => {
    const { field, onEnter } = show("buy", 3);

    fireEvent.keyDown(field, { key: "ArrowDown" });
    fireEvent.keyDown(field, { key: "Enter" });

    expect(onEnter.mock.calls).toEqual([[false], [true]]);
  });

  it("should select nothing with Enter while nothing is searched for", () => {
    const { field, onEnter } = show();

    fireEvent.keyDown(field, { key: "Enter" });

    expect(onEnter).not.toHaveBeenCalled();
  });

  it("should leave Enter with Control or Command to the preview, which it opens", () => {
    const { field, onEnter } = show("buy", 3);

    expect(fireEvent.keyDown(field, { key: "Enter", ctrlKey: true })).toBe(true);
    expect(fireEvent.keyDown(field, { key: "Enter", metaKey: true })).toBe(true);
    expect(onEnter).not.toHaveBeenCalled();
  });

  it("should leave the keys that only compose a character to the input method", () => {
    const { field, onEnter, onSearch } = show("bu", 3);

    fireEvent.keyDown(field, { key: "Enter", isComposing: true });
    fireEvent.keyDown(field, { key: "Escape", keyCode: 229 });

    expect(onEnter).not.toHaveBeenCalled();
    expect(onSearch).not.toHaveBeenCalled();
  });

  it("should take the keys when it is asked for, with what it holds selected", () => {
    const { field } = show("buy", 3);

    act(() => field.blur());
    act(() => useLayersStore.getState().seek());

    expect(document.activeElement).toBe(field);
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 3]);
    expect(useLayersStore.getState().sought).toBe(false);
  });
});
