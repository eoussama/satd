import type { JSX } from "react";

import { createTextDraw, EFont } from "@satd/model";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Profiler } from "react";
import { describe, expect, it, vi } from "vitest";

import { usePlay } from "../../../hooks/play.hook.ts";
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

/**
 * @description
 * The screen with the preview run in it
 *
 * @returns The rendered screen
 */
function Subject(): JSX.Element {
  return <PlayScreen {...usePlay()} />;
}

describe("the screen of the preview", () => {
  it("should have a stop of the Tab key for each thing that can be clicked, in the order of the screen", () => {
    put("third", "second", "first");
    render(<Subject />);

    expect(screen.getAllByRole("button").map(stop => stop.getAttribute("aria-label"))).toEqual(["first, hud:radardisc", "second, hud:radardisc", "third, hud:radardisc"]);
    expect(screen.getByRole("group", { name: "The game's screen", description: /^3 TextDraws on it can be clicked/ })).toBeDefined();
  });

  it("should have them from the start, before anything of the preview was painted", () => {
    const counts: Array<number> = [];

    put("one", "two");
    render(<Profiler id="screen" onRender={() => counts.push(document.querySelectorAll("[data-zone]").length)}><Subject /></Profiler>);

    expect(counts.slice(0, 2)).toEqual([0, 2]);
  });

  it("should have none while the player does not select, or nothing can be clicked", () => {
    put("one");
    render(<Subject />);
    act(() => usePlayStore.getState().setSelecting(false));

    expect(screen.queryAllByRole("button")).toEqual([]);
    expect(screen.getByRole("group", { description: "Nothing on it can be clicked." })).toBeDefined();
  });

  it("should render nothing again as something else is pointed at", () => {
    const onRender = vi.fn();

    put("one", "two");
    render(<Profiler id="screen" onRender={onRender}><Subject /></Profiler>);
    onRender.mockClear();

    act(() => usePlayStore.getState().point(["one"]));
    act(() => usePlayStore.getState().point(["two"]));

    expect(onRender).not.toHaveBeenCalled();
  });

  it("should tell the script of what is pressed", () => {
    put("one");
    render(<Subject />);
    fireEvent.click(screen.getByRole("button", { name: /^one/ }));

    expect(usePlayStore.getState().click?.call).toBe("OnPlayerClickTextDraw(playerid, Text:one)");
  });
});
