import { fireEvent, render, screen } from "@testing-library/react";
import { MousePointer2, Square } from "lucide-react";
import { describe, expect, it } from "vitest";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ToolButton from "./ToolButton.tsx";



/**
 * @description
 * Render a button for the tool that draws boxes, the one that draws sprites, and the one that selects
 */
function mount(): void {
  render(
    <TooltipProvider>
      <ToolButton command={ECommand.SELECT_TOOL} title="Select" kind={null} on={false}><MousePointer2 /></ToolButton>
      <ToolButton command={ECommand.NEW_BOX} title="Box" kind={ETextDrawKind.BOX} on><Square /></ToolButton>
      <ToolButton command={ECommand.NEW_SPRITE} title="Sprite" kind={ETextDrawKind.SPRITE} on={false}><Square /></ToolButton>
    </TooltipProvider>,
  );
}

/**
 * @description
 * Have the pointer do something with a button
 *
 * @param name - What the button is called
 * @param clientX - How far to the right the pointer goes with it
 */
function drag(name: string, clientX: number): void {
  fireEvent.pointerDown(screen.getByRole("button", { name }), { button: 0, isPrimary: true, pointerId: 1, clientX: 0 });
  window.dispatchEvent(new PointerEvent("pointermove", { buttons: 1, pointerId: 1, clientX }));
}

describe("a tool of the toolbox", () => {
  it("should take the tool up as it is pressed, and say whether it is", () => {
    mount();
    expect(screen.getAllByRole("button").map(button => button.getAttribute("aria-pressed"))).toEqual(["false", "true", "false"]);

    fireEvent.click(screen.getByRole("button", { name: "Box" }));
    expect(useToolStore.getState()).toMatchObject({ tool: ETextDrawKind.BOX, picker: null });
  });

  it("should open what is picked for it with the tool, say that it does, and put both down as it is pressed again", () => {
    mount();

    const sprite = screen.getByRole("button", { name: "Sprite" });

    expect([sprite.getAttribute("aria-haspopup"), sprite.getAttribute("aria-expanded")]).toEqual(["dialog", "false"]);
    expect(screen.getByRole("button", { name: "Box" }).hasAttribute("aria-haspopup")).toBe(false);

    fireEvent.click(sprite);
    expect(useToolStore.getState()).toMatchObject({ tool: ETextDrawKind.SPRITE, picker: ETextDrawKind.SPRITE });
    expect(sprite.getAttribute("aria-expanded")).toBe("true");

    fireEvent.click(sprite);
    expect(useToolStore.getState()).toMatchObject({ tool: null, picker: null });
  });

  it("should be carried once the pointer goes on with it, which what selects is not", () => {
    mount();
    drag("Select", 40);
    expect(useToolStore.getState().carried).toBeNull();
    window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1 }));

    drag("Box", 40);
    expect(useToolStore.getState().carried).toEqual({ kind: ETextDrawKind.BOX, name: "Box", picked: null });

    window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientX: 40 }));
    expect(useToolStore.getState().carried).toBeNull();
  });
});
