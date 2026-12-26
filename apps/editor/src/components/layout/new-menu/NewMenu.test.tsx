import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import NewMenu from "./NewMenu.tsx";



/**
 * @description
 * Render the New menu and open it
 */
function open(): void {
  render(<TooltipProvider><NewMenu /></TooltipProvider>);
  fireEvent.click(screen.getByRole("button", { name: "New" }));
}

describe("the new menu", () => {
  it("should be closed until its button is clicked", () => {
    render(<TooltipProvider><NewMenu /></TooltipProvider>);

    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("should offer each kind of TextDraw, by its name alone and with the key that adds one", () => {
    open();

    expect(screen.getAllByRole("menuitem").map(item => item.textContent)).toEqual(["TextT", "BoxB", "SpriteS", "Model previewM"]);
  });

  it("should take up the tool that draws the kind that is clicked, and show it", () => {
    const kinds = [
      ["Text", ETextDrawKind.TEXT],
      ["Box", ETextDrawKind.BOX],
      ["Sprite", ETextDrawKind.SPRITE],
      ["Model preview", ETextDrawKind.PREVIEW],
    ] as const;

    render(<TooltipProvider><NewMenu /></TooltipProvider>);

    const button = screen.getByRole("button", { name: "New" });

    expect(button.querySelector("[data-kind]")).toBeNull();

    for (const [name, kind] of kinds) {
      fireEvent.click(button);
      fireEvent.click(screen.getByRole("menuitem", { name: new RegExp(`^${name}`) }));

      expect(useToolStore.getState().tool).toBe(kind);
      expect(button.querySelector("[data-kind]")?.getAttribute("data-kind")).toBe(kind);
    }

    act(() => useToolStore.getState().take(null));

    expect(button.querySelector("[data-kind]")).toBeNull();
  });

  it("should give the keys to the canvas once a tool is taken up, and back to its button when nothing is picked", async () => {
    render(
      <TooltipProvider>
        <div data-slot="canvas" tabIndex={0} />
        <NewMenu />
      </TooltipProvider>,
    );

    const button = screen.getByRole("button", { name: "New" });

    fireEvent.click(button);
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });

    await waitFor(() => expect(document.activeElement).toBe(button));

    fireEvent.click(button);
    fireEvent.click(screen.getByRole("menuitem", { name: /^Box/ }));

    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(document.activeElement).toBe(document.querySelector("[data-slot=canvas]"));
  });

  it("should say what it is for in a tooltip", async () => {
    render(<TooltipProvider delay={0}><NewMenu /></TooltipProvider>);
    fireEvent.focus(screen.getByRole("button", { name: "New" }));

    expect(await screen.findByText("New TextDraw")).toBeDefined();
  });
});
