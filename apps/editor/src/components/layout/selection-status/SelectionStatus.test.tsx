import { createTextDraw, EFont } from "@satd/model";
import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { addTextDraw } from "../../../core/document/document.helper.ts";
import { selectUnits, toGroupUnit } from "../../../core/group/unit.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { editNest } from "../../../test/groups.ts";
import { addSprite } from "../../../test/pointer.ts";
import SelectionStatus from "./SelectionStatus.tsx";



describe("the selection in the status bar", () => {
  beforeEach(() => {
    useViewStore.setState({ screen: { width: 1920, height: 1344 } });
    addSprite("Radar", 100, 100, 40, 20.5);
    addSprite("Badge", 200, 150, 30, 30);
  });

  it("should be nothing while nothing is selected", () => {
    const { container } = render(<SelectionStatus />);

    expect(container.textContent).toBe("");
  });

  it("should say what the one TextDraw is and how large, in units and in pixels of the target screen", () => {
    useDocumentStore.getState().select(["Radar"]);
    render(<SelectionStatus />);

    expect(screen.getByTitle("Selection").textContent).toBe("Radar");
    expect(screen.getByTitle("Size of the selection, in canvas units").textContent).toBe("40 × 20.5 units");
    expect(screen.getByTitle("Size of the selection, in pixels of the target screen").textContent).toBe("120 × 61.5 px");
  });

  it("should say how large the rectangle around several is, and follow them", () => {
    useDocumentStore.getState().select(["Radar", "Badge"]);
    render(<SelectionStatus />);

    expect(screen.queryByTitle("Selection")).toBeNull();
    expect(screen.getByTitle("Size of the selection, in canvas units").textContent).toBe("130 × 80 units");

    act(() => useViewStore.getState().setScreen({ width: 640, height: 448 }));

    expect(screen.getByTitle("Size of the selection, in pixels of the target screen").textContent).toBe("130 × 80 px");
  });

  it("should say what the one group is called, and how large the frame around it is", () => {
    editNest({ Card: ["a", "b"] });
    selectUnits([toGroupUnit("Card")]);
    render(<SelectionStatus />);

    expect(screen.getByTitle("Selection").textContent).toBe("Card");
    expect(screen.getByTitle("Size of the selection, in canvas units").textContent).toBe("150 × 50 units");
  });

  it("should tell the room of a text, which is what its handles resize", () => {
    const box = createTextDraw({ id: "box", name: "Box", text: "_", font: EFont.PRICEDOWN, useBox: true, position: { x: 104, y: 104 }, letterSize: { x: 0, y: 2 }, textSize: { x: 200, y: 0 } });

    useDocumentStore.getState().change("Add", document => addTextDraw(document, box));
    useDocumentStore.getState().select(["box"]);
    render(<SelectionStatus />);

    // It is 96 by 18 units, which are 288 by 54 pixels here, and the box reaches four pixels past them on every side.
    expect(screen.getByTitle("Size of the selection, in pixels of the target screen").textContent).toBe("296 × 62 px");
    expect(screen.getByTitle("Size of the selection, in canvas units").textContent).toBe("98.67 × 20.67 units");
  });

  it("should go along with a drag on the canvas", () => {
    useDocumentStore.getState().select(["Radar"]);
    render(<SelectionStatus />);

    const size = screen.getByTitle("Size of the selection, in canvas units");

    useToolStore.getState().hold(useDocumentStore.getState());
    useDocumentStore.getState().beginGesture("Resize");
    useDocumentStore.getState().updateGesture(document => ({
      ...document,
      textdraws: document.textdraws.map(textdraw => ({ ...textdraw, textSize: { x: 60, y: 30 } })),
    }));

    expect(size.textContent).toBe("60 × 30 units");

    useDocumentStore.getState().cancelGesture();
    useToolStore.getState().hold(null);

    expect(size.textContent).toBe("40 × 20.5 units");
  });
});
