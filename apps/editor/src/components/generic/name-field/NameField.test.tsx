import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import NameField from "./NameField.tsx";



const onClose = vi.fn();

describe("the field something is renamed in", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    render(<NameField name="Card" label="Prefab name" onClose={onClose} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Prefab name" }), { target: { value: "Button" } });
  });

  it("should give the name with Enter, once", () => {
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
    fireEvent.blur(screen.getByRole("textbox"));

    expect(onClose).toHaveBeenCalledExactlyOnceWith("Button", false);
  });

  it("should give it as the field is left, and say that the focus went elsewhere", () => {
    act(() => screen.getByRole("textbox").blur());

    expect(onClose).toHaveBeenCalledExactlyOnceWith("Button", true);
  });

  it("should keep the name with Escape, and leave Enter to an input method that is composing", () => {
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter", keyCode: 229 });
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Escape" });
    expect(onClose).toHaveBeenCalledExactlyOnceWith("", false);
  });

  it("should keep its keys from what it is in, but for what can be a shortcut of the editor", () => {
    const heard = vi.fn((event: KeyboardEvent) => event.key);

    window.addEventListener("keydown", heard);
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "ArrowDown" });
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "k" });
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "s", metaKey: true });
    window.removeEventListener("keydown", heard);

    expect(heard.mock.results.map(({ value }) => value as string)).toEqual(["s"]);
  });
});
