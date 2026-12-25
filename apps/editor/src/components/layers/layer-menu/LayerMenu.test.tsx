import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { addSprite } from "../../../test/pointer.ts";
import { ContextMenu, ContextMenuTrigger } from "../../ui/context-menu.tsx";
import LayerMenu from "./LayerMenu.tsx";



describe("the layer menu", () => {
  it("should offer what can be done with the selected TextDraws", () => {
    addSprite("a", 100, 100);
    render(
      <ContextMenu>
        <ContextMenuTrigger>Target</ContextMenuTrigger>
        <LayerMenu />
      </ContextMenu>,
    );
    fireEvent.contextMenu(screen.getByText("Target"));

    expect(screen.getByRole("menuitem", { name: /Rename/ })).toBeDefined();
    expect(screen.getByRole("menuitem", { name: "Order" })).toBeDefined();
  });
});
