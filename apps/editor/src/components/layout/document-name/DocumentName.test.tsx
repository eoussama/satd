import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import DocumentName from "./DocumentName.tsx";



describe("the document name field", () => {
  it("should open with the name the document has, the focus, and the whole name selected", () => {
    render(<DocumentName name="Untitled" onCommit={vi.fn()} onCancel={vi.fn()} />);

    const field = screen.getByRole<HTMLInputElement>("textbox", { name: "Document name" });

    expect(field.value).toBe("Untitled");
    expect(document.activeElement).toBe(field);
    expect(field.selectionStart).toBe(0);
    expect(field.selectionEnd).toBe("Untitled".length);
  });

  it("should take its width from what is typed, set out of sight the way the button sets the name", () => {
    render(<DocumentName name="Untitled" onCommit={vi.fn()} onCancel={vi.fn()} />);

    const field = screen.getByRole("textbox", { name: "Document name" });
    const measure = field.previousElementSibling;

    expect(measure?.textContent).toBe("Untitled");
    expect(measure?.getAttribute("aria-hidden")).toBe("true");
    expect(measure?.className).toContain("invisible");

    fireEvent.change(field, { target: { value: "Fuel gauge  " } });

    expect(measure?.textContent).toBe("Fuel gauge  ");
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
  });

  it("should answer with what was typed on Enter, as a field that was not left, and keep the key to itself", () => {
    const onCommit = vi.fn();
    const onCancel = vi.fn();

    render(<DocumentName name="Untitled" onCommit={onCommit} onCancel={onCancel} />);

    const field = screen.getByRole("textbox", { name: "Document name" });

    fireEvent.change(field, { target: { value: "Speedometer" } });

    expect(fireEvent.keyDown(field, { key: "Enter" })).toBe(false);
    expect(onCommit).toHaveBeenCalledExactlyOnceWith("Speedometer", false);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("should answer on Enter as part of a shortcut too, and leave the key to the editor", () => {
    const onCommit = vi.fn();

    render(<DocumentName name="Untitled" onCommit={onCommit} onCancel={vi.fn()} />);

    const field = screen.getByRole("textbox", { name: "Document name" });

    fireEvent.change(field, { target: { value: "Speedometer" } });

    expect(fireEvent.keyDown(field, { key: "Enter", ctrlKey: true })).toBe(true);
    expect(onCommit).toHaveBeenCalledExactlyOnceWith("Speedometer", false);
  });

  it("should give up on Escape, whatever was typed, and keep the key to itself", () => {
    const onCommit = vi.fn();
    const onCancel = vi.fn();

    render(<DocumentName name="Untitled" onCommit={onCommit} onCancel={onCancel} />);

    const field = screen.getByRole("textbox", { name: "Document name" });

    fireEvent.change(field, { target: { value: "Speedometer" } });

    expect(fireEvent.keyDown(field, { key: "Escape" })).toBe(false);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("should answer with what was typed when the field loses the focus, as a field that was left", () => {
    const onCommit = vi.fn();

    render(<DocumentName name="Untitled" onCommit={onCommit} onCancel={vi.fn()} />);

    const field = screen.getByRole("textbox", { name: "Document name" });

    fireEvent.change(field, { target: { value: "Fuel gauge" } });
    fireEvent.blur(field);

    expect(onCommit).toHaveBeenCalledExactlyOnceWith("Fuel gauge", true);
  });

  it("should answer once, though the field loses the focus after it has answered", () => {
    const onCommit = vi.fn();
    const onCancel = vi.fn();

    render(<DocumentName name="Untitled" onCommit={onCommit} onCancel={onCancel} />);

    const field = screen.getByRole("textbox", { name: "Document name" });

    fireEvent.keyDown(field, { key: "Escape" });
    fireEvent.blur(field);
    fireEvent.keyDown(field, { key: "Enter" });

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("should leave Enter and Escape to an input method that is composing, and answer nothing", () => {
    const onCommit = vi.fn();
    const onCancel = vi.fn();

    render(<DocumentName name="Untitled" onCommit={onCommit} onCancel={onCancel} />);

    const field = screen.getByRole("textbox", { name: "Document name" });

    expect(fireEvent.keyDown(field, { key: "Enter", isComposing: true })).toBe(true);
    expect(fireEvent.keyDown(field, { key: "Escape", isComposing: true })).toBe(true);
    expect(fireEvent.keyDown(field, { key: "Enter", keyCode: 229 })).toBe(true);
    expect(onCommit).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();

    fireEvent.keyDown(field, { key: "Enter" });

    expect(onCommit).toHaveBeenCalledExactlyOnceWith("Untitled", false);
  });

  it("should leave every other key to the field", () => {
    const onCommit = vi.fn();

    render(<DocumentName name="Untitled" onCommit={onCommit} onCancel={vi.fn()} />);

    expect(fireEvent.keyDown(screen.getByRole("textbox"), { key: "z", ctrlKey: true })).toBe(true);
    expect(onCommit).not.toHaveBeenCalled();
  });
});
