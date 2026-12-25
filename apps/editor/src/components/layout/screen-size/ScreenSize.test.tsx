import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import ScreenSize from "./ScreenSize.tsx";



const SCREEN = { width: 1920, height: 1080 };

/**
 * @description
 * Find the two fields
 *
 * @returns The field of the width and the field of the height
 */
function fields(): [width: HTMLInputElement, height: HTMLInputElement] {
  return [
    screen.getByRole<HTMLInputElement>("textbox", { name: "Screen width" }),
    screen.getByRole<HTMLInputElement>("textbox", { name: "Screen height" }),
  ];
}

describe("the screen size fields", () => {
  it("should open with the size the screen has, the focus in the width, and the whole width selected", () => {
    render(<ScreenSize screen={SCREEN} width={180} onCommit={vi.fn()} onCancel={vi.fn()} />);

    const [width, height] = fields();

    expect(width.value).toBe("1920");
    expect(height.value).toBe("1080");
    expect(document.activeElement).toBe(width);
    expect(width.selectionStart).toBe(0);
    expect(width.selectionEnd).toBe(4);
  });

  it("should be a named group, as wide as it is told to be", () => {
    render(<ScreenSize screen={SCREEN} width={180} onCommit={vi.fn()} onCancel={vi.fn()} />);

    expect(screen.getByRole("group", { name: "Custom screen size" }).style.width).toBe("180px");
  });

  it("should answer with the size that was typed on Enter in either field, as fields that were not left", () => {
    const onCommit = vi.fn();

    render(<ScreenSize screen={SCREEN} width={180} onCommit={onCommit} onCancel={vi.fn()} />);

    const [width, height] = fields();

    fireEvent.change(width, { target: { value: "1000" } });
    fireEvent.change(height, { target: { value: " 700 " } });

    expect(fireEvent.keyDown(height, { key: "Enter" })).toBe(false);
    expect(onCommit).toHaveBeenCalledExactlyOnceWith({ width: 1000, height: 700 }, false);
  });

  it("should give up on Escape, whatever was typed", () => {
    const onCommit = vi.fn();
    const onCancel = vi.fn();

    render(<ScreenSize screen={SCREEN} width={180} onCommit={onCommit} onCancel={onCancel} />);

    const [width] = fields();

    fireEvent.change(width, { target: { value: "1000" } });

    expect(fireEvent.keyDown(width, { key: "Escape" })).toBe(false);
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("should keep the length the screen has for a field that holds no number", () => {
    const onCommit = vi.fn();

    render(<ScreenSize screen={SCREEN} width={180} onCommit={onCommit} onCancel={vi.fn()} />);

    const [width, height] = fields();

    fireEvent.change(width, { target: { value: "" } });
    fireEvent.change(height, { target: { value: "tall" } });
    fireEvent.keyDown(width, { key: "Enter" });

    expect(onCommit).toHaveBeenCalledExactlyOnceWith(SCREEN, false);
  });

  it("should not answer when the focus goes from one field to the other", () => {
    const onCommit = vi.fn();

    render(<ScreenSize screen={SCREEN} width={180} onCommit={onCommit} onCancel={vi.fn()} />);

    const [width, height] = fields();

    fireEvent.change(width, { target: { value: "1000" } });
    act(() => height.focus());

    expect(onCommit).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(height);
  });

  it("should answer with what was typed when the focus leaves both fields, as fields that were left", () => {
    const onCommit = vi.fn();

    render(
      <>
        <ScreenSize screen={SCREEN} width={180} onCommit={onCommit} onCancel={vi.fn()} />
        <button type="button">Elsewhere</button>
      </>,
    );

    const [width] = fields();

    fireEvent.change(width, { target: { value: "1280" } });
    act(() => screen.getByRole("button", { name: "Elsewhere" }).focus());

    expect(onCommit).toHaveBeenCalledExactlyOnceWith({ width: 1280, height: 1080 }, true);
  });

  it("should answer once, though the fields lose the focus as they go away", () => {
    const onCommit = vi.fn();
    const onCancel = vi.fn();

    render(<ScreenSize screen={SCREEN} width={180} onCommit={onCommit} onCancel={onCancel} />);

    const [width] = fields();

    fireEvent.keyDown(width, { key: "Escape" });
    act(() => width.blur());

    expect(onCancel).toHaveBeenCalledOnce();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("should leave Enter to an input method that is composing what is typed", () => {
    const onCommit = vi.fn();

    render(<ScreenSize screen={SCREEN} width={180} onCommit={onCommit} onCancel={vi.fn()} />);

    fireEvent.keyDown(fields()[0], { key: "Enter", isComposing: true });
    fireEvent.keyDown(fields()[0], { key: "Enter", keyCode: 229 });

    expect(onCommit).not.toHaveBeenCalled();
  });
});
