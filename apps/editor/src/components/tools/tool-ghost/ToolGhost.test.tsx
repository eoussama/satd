import { act, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import ToolGhost from "./ToolGhost.tsx";



describe("what goes with the pointer while it carries a tool", () => {
  it("should say what is carried for as long as it is, and be no part of what is read", () => {
    render(<ToolGhost />);

    const find = (): Element | null => document.querySelector("[data-slot=tool-ghost]");

    expect(find()).toBeNull();

    act(() => useToolStore.getState().carry({ kind: ETextDrawKind.PREVIEW, name: "Infernus", picked: { preview: 411 } }));

    expect(find()?.textContent).toBe("Infernus");
    expect(find()?.querySelector("[data-kind=preview]")).not.toBeNull();
    expect(find()?.getAttribute("aria-hidden")).toBe("true");

    act(() => useToolStore.getState().carry(null));

    expect(find()).toBeNull();
  });
});
