import { createTextDraw, EFont } from "@satd/model";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Profiler } from "react";
import { describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../../state/document.state.ts";
import { usePlayStore } from "../../../state/play.state.ts";
import PlayScreen from "./PlayScreen.tsx";



/**
 * @description
 * Put sprites a player can select on the screen, one beside the other
 *
 * @param names - What they are called, from the last to the first across the screen
 */
function put(...names: ReadonlyArray<string>): void {
  const textdraws = names.map((name, index) => createTextDraw({ id: name, name, font: EFont.SPRITE, text: "hud:radardisc", selectable: true, position: { x: 400 - index * 100, y: 100 }, textSize: { x: 80, y: 40 } }));

  useDocumentStore.getState().change("Set", document => ({ ...document, textdraws }));
}

describe("the screen of the preview", () => {
  it("should have a stop of the Tab key for each thing that can be clicked, in the order of the screen", () => {
    put("third", "second", "first");
    render(<PlayScreen />);

    expect(screen.getAllByRole("button").map(stop => stop.getAttribute("aria-label"))).toEqual(["first, hud:radardisc", "second, hud:radardisc", "third, hud:radardisc"]);
    expect(screen.getByRole("group", { name: "The game's screen", description: /^3 TextDraws on it can be clicked/ })).toBeDefined();
  });

  it("should have none while the player does not select, or nothing can be clicked", () => {
    put("one");
    render(<PlayScreen />);
    act(() => usePlayStore.getState().setSelecting(false));

    expect(screen.queryAllByRole("button")).toEqual([]);
    expect(screen.getByRole("group", { description: "Nothing on it can be clicked." })).toBeDefined();
  });

  it("should render nothing again as something else is pointed at", () => {
    const onRender = vi.fn();

    put("one", "two");
    render(<Profiler id="screen" onRender={onRender}><PlayScreen /></Profiler>);
    onRender.mockClear();

    act(() => usePlayStore.getState().point(["one"]));
    act(() => usePlayStore.getState().point(["two"]));

    expect(onRender).not.toHaveBeenCalled();
  });

  it("should tell the script of what is pressed", () => {
    put("one");
    render(<PlayScreen />);
    fireEvent.click(screen.getByRole("button", { name: /^one/ }));

    expect(usePlayStore.getState().click?.call).toBe("OnPlayerClickTextDraw(playerid, Text:one)");
  });
});
