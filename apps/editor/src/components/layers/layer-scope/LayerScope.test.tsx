import type { ILayerScopeProps } from "../../../core/types/props/layer-scope.props.type.ts";

import { createTextDraw, EScope } from "@satd/model";
import { act, fireEvent, render as renderBare, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { addTextDraw } from "../../../core/document/document.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import LayerScope from "./LayerScope.tsx";



/**
 * @description
 * Render the row that heads a scope, where a tip can show
 *
 * @param row - The row
 * @returns What was rendered
 */
function render(row: React.ReactElement<ILayerScopeProps>): ReturnType<typeof renderBare> {
  return renderBare(row, { wrapper: TooltipProvider });
}



describe("the row that heads a scope", () => {
  it("should name its scope", () => {
    render(<LayerScope scope={EScope.PLAYER} count={3} top={0} />);

    expect(screen.getByText("Per-player")).toBeDefined();
  });

  it("should say how many TextDraws the scope has, of how many a server holds", () => {
    const { unmount } = render(<LayerScope scope={EScope.PLAYER} count={3} top={0} />);

    expect(screen.getByText("3 / 256")).toBeDefined();

    unmount();
    render(<LayerScope scope={EScope.GLOBAL} count={12} top={0} />);

    expect(screen.getByText("12 / 2048")).toBeDefined();
  });

  it("should show the count as an error once the scope has more than a server holds", () => {
    const { unmount } = render(<LayerScope scope={EScope.PLAYER} count={256} top={0} />);

    expect(screen.getByText("256 / 256").classList.contains("text-destructive")).toBe(false);

    unmount();
    render(<LayerScope scope={EScope.PLAYER} count={257} top={0} />);

    expect(screen.getByText("257 / 256").classList.contains("text-destructive")).toBe(true);
  });

  it("should stand where it is told to in the list", () => {
    const { container } = render(<LayerScope scope={EScope.GLOBAL} count={1} top={84} />);

    expect((container.querySelector("[data-scope]") as HTMLElement).style.top).toBe("84px");
  });

  it("should have a line over it, but for the first one, which has that of the search over the list", () => {
    const { container } = render(<LayerScope scope={EScope.PLAYER} count={1} top={0} />);

    expect(container.querySelector("[data-scope]")?.classList.contains("border-t")).toBe(false);

    render(<LayerScope scope={EScope.GLOBAL} count={1} top={84} />);

    expect(document.querySelector(`[data-scope="${EScope.GLOBAL}"]`)?.classList.contains("border-t")).toBe(true);
  });

  it("should hide all of its scope with its mark and show them again, and say which it does", () => {
    for (const [id, scope] of [["a", EScope.GLOBAL], ["b", EScope.PLAYER], ["c", EScope.GLOBAL]] as const) {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id, scope })));
    }

    const { container } = render(<LayerScope scope={EScope.GLOBAL} count={2} top={0} />);
    const button = container.querySelector("[data-row-action=hide-scope]")!;

    expect(button.hasAttribute("data-shown")).toBe(false);

    fireEvent.click(button);

    expect([...useDocumentStore.getState().hidden]).toEqual(["a", "c"]);
    expect(button.hasAttribute("data-shown")).toBe(true);

    act(() => useDocumentStore.getState().setHidden(["a"], false));

    expect(button.hasAttribute("data-shown")).toBe(false);

    fireEvent.click(button);
    fireEvent.click(button);

    expect(useDocumentStore.getState().hidden.size).toBe(0);
  });

  it("should have nothing to hide in a scope with no TextDraws", () => {
    const { container } = render(<LayerScope scope={EScope.PLAYER} count={0} top={0} />);

    expect(container.querySelector("[data-row-action]")).toBeNull();
  });

  it("should be no row to select", () => {
    render(<LayerScope scope={EScope.GLOBAL} count={1} top={0} />);

    expect(screen.queryByRole("option")).toBeNull();
  });
});
