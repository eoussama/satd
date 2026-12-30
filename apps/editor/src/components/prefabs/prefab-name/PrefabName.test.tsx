import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renamePrefab } from "../../../core/prefab/manage.helper.ts";
import PrefabName from "./PrefabName.tsx";



const onClose = vi.fn();

vi.mock("../../../core/prefab/manage.helper.ts", () => ({ renamePrefab: vi.fn(async () => true) }));

describe("the field a prefab is renamed in", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    render(<PrefabName id="p1" name="Card" onClose={onClose} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Prefab name" }), { target: { value: "Button" } });
  });

  it("should give the name with Enter, once", () => {
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
    fireEvent.blur(screen.getByRole("textbox"));

    expect(renamePrefab).toHaveBeenCalledExactlyOnceWith("p1", "Button");
    expect(onClose).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("should give it as the field is left, and say that the focus went elsewhere", () => {
    act(() => screen.getByRole("textbox").blur());

    expect(renamePrefab).toHaveBeenCalledExactlyOnceWith("p1", "Button");
    expect(onClose).toHaveBeenCalledExactlyOnceWith(true);
  });

  it("should keep the name with Escape, and leave Enter to an input method that is composing", () => {
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter", keyCode: 229 });
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Escape" });
    expect(renamePrefab).toHaveBeenCalledExactlyOnceWith("p1", "");
  });
});
