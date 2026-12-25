import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../../state/document.state.ts";
import App from "./App.tsx";



/**
 * @description
 * Add a TextDraw to the document from the document menu
 */
function addTextDraw(): void {
  fireEvent.click(screen.getByRole("button", { name: /^Document/ }));
  fireEvent.click(screen.getByRole("menuitem", { name: "New TextDraw" }));
}

describe("the app", () => {
  it("should name the editor and say which version it is", () => {
    render(<App />);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("SATD");
    expect(screen.getByText(/^v\d+\.\d+\.\d+$/)).toBeDefined();
  });

  it("should lay out its frame: the top bar, the two panels around the stage, and the status bar", () => {
    render(<App />);

    expect(screen.getByRole("banner")).toBeDefined();
    expect(screen.getByRole("complementary", { name: "Layers" })).toBeDefined();
    expect(screen.getByRole("main")).toBeDefined();
    expect(screen.getByRole("complementary", { name: "Properties" })).toBeDefined();
    expect(screen.getByRole("status").textContent).toBe("0 TextDraws");
  });

  it("should put the layers panel before the stage and the properties panel after it", () => {
    render(<App />);

    const stage = screen.getByRole("main");

    expect(stage.previousElementSibling).toBe(screen.getByRole("complementary", { name: "Layers" }));
    expect(stage.nextElementSibling).toBe(screen.getByRole("complementary", { name: "Properties" }));
  });

  it("should lay the game's screen out at the canvas's proportions", () => {
    render(<App />);

    expect(screen.getByRole("region", { name: "Game screen" }).style.aspectRatio).toBe("640 / 448");
  });

  it("should give the stage the room of a panel that is collapsed, from the top bar or from the panel", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("banner").querySelector("[aria-label='Toggle layers panel']")!);

    expect(screen.queryByRole("complementary", { name: "Layers" })).toBeNull();
    expect(screen.getByRole("main").previousElementSibling).toBeNull();

    fireEvent.click(screen.getByRole("banner").querySelector("[aria-label='Toggle layers panel']")!);
    fireEvent.click(screen.getByRole("complementary", { name: "Properties" }).querySelector("[aria-label='Toggle properties panel']")!);

    expect(screen.getByRole("complementary", { name: "Layers" })).toBeDefined();
    expect(screen.queryByRole("complementary", { name: "Properties" })).toBeNull();
  });

  it("should add a TextDraw from the document menu, count it, and undo and redo it from the top bar", () => {
    render(<App />);
    addTextDraw();

    expect(screen.getByRole("status").textContent).toBe("1 TextDraw, 1 selected");

    fireEvent.click(screen.getByRole("button", { name: "Undo" }));

    expect(screen.getByRole("status").textContent).toBe("0 TextDraws");

    fireEvent.click(screen.getByRole("button", { name: "Redo" }));

    expect(screen.getByRole("status").textContent).toBe("1 TextDraw");
  });

  it("should run the commands of the shortcuts pressed anywhere in it", () => {
    render(<App />);
    addTextDraw();

    fireEvent.keyDown(document.body, { key: "z", code: "KeyZ", ctrlKey: true });

    expect(screen.getByRole("status").textContent).toBe("0 TextDraws");

    fireEvent.keyDown(document.body, { key: "Z", code: "KeyZ", ctrlKey: true, shiftKey: true });
    fireEvent.keyDown(document.body, { key: "a", code: "KeyA", ctrlKey: true });

    expect(screen.getByRole("status").textContent).toBe("1 TextDraw, 1 selected");

    fireEvent.keyDown(document.body, { key: "d", code: "KeyD", ctrlKey: true });

    expect(screen.getByRole("status").textContent).toBe("2 TextDraws, 1 selected");

    fireEvent.keyDown(document.body, { key: "Delete", code: "Delete" });

    expect(screen.getByRole("status").textContent).toBe("1 TextDraw");

    fireEvent.keyDown(document.body, { key: "@", code: "Digit2", ctrlKey: true, shiftKey: true });

    expect(screen.queryByRole("complementary", { name: "Properties" })).toBeNull();
  });

  it("should leave the keys to the field while the document is renamed", () => {
    render(<App />);
    addTextDraw();
    fireEvent.click(screen.getByRole("button", { name: /^Document/ }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Rename" }));

    const field = screen.getByRole("textbox", { name: "Document name" });

    fireEvent.keyDown(field, { key: "z", code: "KeyZ", ctrlKey: true });
    fireEvent.keyDown(field, { key: "Backspace", code: "Backspace" });
    fireEvent.keyDown(field, { key: "a", code: "KeyA", ctrlKey: true });

    expect(screen.getByRole("status").textContent).toBe("1 TextDraw, 1 selected");
    expect(useDocumentStore.getState().history.past).toHaveLength(1);
  });

  it("should not deselect on the Escape that gives up on renaming the document", () => {
    render(<App />);
    addTextDraw();
    fireEvent.click(screen.getByRole("button", { name: /^Document/ }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Rename" }));

    fireEvent.keyDown(screen.getByRole("textbox", { name: "Document name" }), { key: "Escape", code: "Escape" });

    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("1 TextDraw, 1 selected");
  });
});
