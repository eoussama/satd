import type { IPlayZone } from "../../../core/types/play.type.ts";

import { createTextDraw } from "@satd/model";
import { act, render } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../../state/document.state.ts";
import { usePlayStore } from "../../../state/play.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PlayWords from "./PlayWords.tsx";



const ZONE: IPlayZone = { id: "buy", label: "Buy", rect: { x: 0, y: 0, width: 10, height: 10 }, isHit: true, place: { x: 5, y: 5 } };

describe("the words of the preview", () => {
  let words: HTMLElement;

  const said = (): string => words.textContent.replace(/\s+/g, " ");

  beforeEach(() => {
    words = render(<TooltipProvider><PlayWords /></TooltipProvider>).container;
  });

  it("should say once that nothing can be clicked, and where that is switched on", () => {
    expect(said()).toBe("Nothing on this screen can be clicked. “Players can click it”, in the properties of a TextDraw, switches it on.");
  });

  it("should say so when what can be clicked is only hidden in the editor", () => {
    act(() => {
      useDocumentStore.getState().change("Set", document => ({ ...document, textdraws: [createTextDraw({ id: "buy", name: "Buy", selectable: true })] }));
      useDocumentStore.getState().setHidden(["buy"], true);
    });

    expect(said()).toBe("What can be clicked on this screen is hidden in the editor.");
  });

  it("should have the line that starts the selection, with the hover color as it is now", () => {
    act(() => usePlayStore.getState().takeZones([ZONE]));

    expect(said()).toBe("Your script starts this with SelectTextDraw(playerid, 0xFFD166FF); Point at something and click it. What the script is told shows here.");

    act(() => useViewStore.getState().setHoverColor(0xFF000080));

    expect(said()).toContain("SelectTextDraw(playerid, 0xFF000080);");
  });

  it("should have the callback of the last click beside it, and come in anew for each", () => {
    act(() => {
      usePlayStore.getState().takeZones([ZONE]);
      usePlayStore.getState().tell("buy", "OnPlayerClickTextDraw(playerid, Text:Buy)");
    });

    const first = words.querySelector(".animate-told");

    expect(said()).toContain("and is told OnPlayerClickTextDraw(playerid, Text:Buy)");

    act(() => usePlayStore.getState().tell("buy", "OnPlayerClickTextDraw(playerid, Text:Buy)"));

    expect(words.querySelector(".animate-told")).not.toBe(first);
  });

  it("should say what is missing while the player does not select", () => {
    act(() => {
      usePlayStore.getState().takeZones([ZONE]);
      usePlayStore.getState().setSelecting(false);
    });

    expect(said()).toBe("A player selects nothing until your script calls SelectTextDraw(playerid, 0xFFD166FF);");
  });

  it("should say why nothing reacts when all there is to select can never be clicked", () => {
    act(() => usePlayStore.getState().takeZones([{ ...ZONE, isHit: false, place: null }]));

    expect(said()).toContain("Nothing here reacts to a click.");
  });
});
