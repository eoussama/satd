import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { EStageTool } from "../core/enums/stage-tool.enum.ts";
import { EToolKind } from "../core/enums/tool-kind.enum.ts";
import { addSprite } from "../test/pointer.ts";
import { useDocumentStore } from "./document.state.ts";
import { useSampleStore } from "./sample.state.ts";
import { useToolStore } from "./tool.state.ts";



describe("the store of the color picker", () => {
  let swatch: HTMLElement;

  beforeEach(() => {
    swatch = document.body.appendChild(document.createElement("button"));
    document.body.append(Object.assign(document.createElement("div"), { tabIndex: 0 }));
    useToolStore.getState().take(EStageTool.COLOR);
    useSampleStore.getState().aim({ hint: "Click to take a tint for car", give: () => {}, back: swatch });
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  it("should forget what a color is taken for as the tool is put down, and give the keys back to where it was asked for", () => {
    useSampleStore.getState().touch({ x: 1, y: 2 });
    useToolStore.getState().take(null);

    expect(useSampleStore.getState()).toMatchObject({ goal: null, finger: null });
    expect(document.activeElement).toBe(swatch);
  });

  it("should remember it while the tool that zooms is taken up in between, and give the keys back once that is put down", () => {
    const { goal } = useSampleStore.getState();

    useToolStore.getState().take(EStageTool.ZOOM);
    expect(useSampleStore.getState().goal).toBe(goal);
    expect(document.activeElement).not.toBe(swatch);

    useToolStore.getState().take(EStageTool.COLOR);
    expect(useSampleStore.getState().goal).toBe(goal);

    useToolStore.getState().take(EStageTool.ZOOM);
    useToolStore.getState().take(null);
    expect(useSampleStore.getState().goal).toBeNull();
    expect(document.activeElement).toBe(swatch);
  });

  it("should leave the keys with the canvas once a tool that draws is taken up instead, which Enter draws with there", () => {
    useToolStore.getState().take(EToolKind.TEXT);

    expect(useSampleStore.getState().goal).toBeNull();
    expect(document.activeElement).not.toBe(swatch);
  });

  it("should leave the keys where they are by then, and where the swatch is gone", () => {
    const other = document.body.appendChild(document.createElement("input"));

    other.focus();
    useToolStore.getState().take(null);
    expect(document.activeElement).toBe(other);

    useToolStore.getState().take(EStageTool.COLOR);
    useSampleStore.getState().aim({ hint: "", give: () => {}, back: swatch });
    other.blur();
    swatch.remove();
    useToolStore.getState().take(null);
    expect(document.activeElement).not.toBe(swatch);
  });

  it("should take a color for what is selected once that is something else, with the tool still taken up", () => {
    addSprite("a", 0, 0);
    useDocumentStore.getState().select(["a"]);

    expect(useSampleStore.getState().goal).toBeNull();
    expect(useToolStore.getState().tool).toBe(EStageTool.COLOR);
  });
});
