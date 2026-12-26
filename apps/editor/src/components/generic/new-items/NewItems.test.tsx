import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import NewItems from "./NewItems.tsx";



describe("the new items", () => {
  it("should take up the tool that draws the kind that is picked", () => {
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent><NewItems /></DropdownMenuContent>
      </DropdownMenu>,
    );
    fireEvent.click(screen.getByText("Open"));

    expect(screen.getAllByRole("menuitem")).toHaveLength(4);

    fireEvent.click(screen.getByRole("menuitem", { name: /^Sprite/ }));

    expect(useToolStore.getState().tool).toBe(ETextDrawKind.SPRITE);
  });
});
