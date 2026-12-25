import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { getTextDrawKind } from "../../../core/textdraw/kind.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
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

  it("should add a TextDraw of the kind that is clicked, and select it", () => {
    const kinds = [
      ["Text", ETextDrawKind.TEXT],
      ["Box", ETextDrawKind.BOX],
      ["Sprite", ETextDrawKind.SPRITE],
      ["Model preview", ETextDrawKind.PREVIEW],
    ] as const;

    render(<TooltipProvider><NewMenu /></TooltipProvider>);

    for (const [name] of kinds) {
      fireEvent.click(screen.getByRole("button", { name: "New" }));
      fireEvent.click(screen.getByRole("menuitem", { name: new RegExp(`^${name}`) }));
    }

    const { history, selection } = useDocumentStore.getState();

    expect(history.present.state.textdraws.map(getTextDrawKind)).toEqual(kinds.map(([, kind]) => kind));
    expect(selection).toEqual([history.present.state.textdraws.at(-1)?.id]);
  });

  it("should say what it is for in a tooltip", async () => {
    render(<TooltipProvider delay={0}><NewMenu /></TooltipProvider>);
    fireEvent.focus(screen.getByRole("button", { name: "New" }));

    expect(await screen.findByText("New TextDraw")).toBeDefined();
  });
});
