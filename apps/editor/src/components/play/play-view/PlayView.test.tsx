import { createTextDraw, EFont } from "@satd/model";
import { render } from "@testing-library/react";
import { Profiler } from "react";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../../state/document.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PlayView from "./PlayView.tsx";



describe("what the preview shows", () => {
  it("should never say that nothing can be clicked before it has looked", () => {
    const button = createTextDraw({ id: "buy", name: "Buy", font: EFont.SPRITE, text: "hud:radardisc", selectable: true, textSize: { x: 80, y: 40 } });
    const said: Array<string> = [];

    useDocumentStore.getState().change("Set", document => ({ ...document, textdraws: [button] }));

    // What is rendered first is rendered again before anything is painted.
    render(<TooltipProvider><Profiler id="view" onRender={() => said.push(document.querySelector("[data-slot=play-words]")?.textContent ?? "")}><PlayView /></Profiler></TooltipProvider>);

    expect(said[1]).toMatch(/^Your script starts this with/);
  });
});
