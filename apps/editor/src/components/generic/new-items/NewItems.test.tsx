import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { getTextDrawKind } from "../../../core/textdraw/kind.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import NewItems from "./NewItems.tsx";



describe("the new items", () => {
  it("should add a TextDraw of the kind that is picked", () => {
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent><NewItems /></DropdownMenuContent>
      </DropdownMenu>,
    );
    fireEvent.click(screen.getByText("Open"));

    expect(screen.getAllByRole("menuitem")).toHaveLength(4);

    fireEvent.click(screen.getByRole("menuitem", { name: /^Sprite/ }));

    expect(useDocumentStore.getState().history.present.state.textdraws.map(getTextDrawKind)).toEqual([ETextDrawKind.SPRITE]);
  });
});
