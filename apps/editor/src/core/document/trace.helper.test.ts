import { createTextDraw } from "@satd/model";
import { EPawnArgument, EPawnProperty } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { carryTraces, copyTraces, forgetTraces } from "./trace.helper.ts";



describe("what the editor keeps beside the document under an id", () => {
  it("should be let go of when a new TextDraw is to have the id", () => {
    useDocumentStore.getState().setHidden(["a", "b"], true);
    useDocumentStore.getState().setLocked(["a"], true);
    useExportStore.getState().remember({ a: { setters: [], arguments: {} } });

    forgetTraces(["a"]);

    expect([...useDocumentStore.getState().hidden]).toEqual(["b"]);
    expect([...useDocumentStore.getState().locked]).toEqual([]);
    expect(useExportStore.getState().settings.read).toEqual({});
  });

  it("should go on under a new id, and stay under the old one for an undo", () => {
    const read = { setters: [], arguments: {} };

    useDocumentStore.getState().setHidden(["a"], true);
    useDocumentStore.getState().setLocked(["b"], true);
    useExportStore.getState().remember({ b: read });

    carryTraces(new Map([["a", "x"], ["b", "y"], ["c", "z"]]));

    expect([...useDocumentStore.getState().hidden]).toEqual(["a", "x"]);
    expect([...useDocumentStore.getState().locked]).toEqual(["b", "y"]);
    expect(useExportStore.getState().settings.read).toEqual({ b: read, y: read });
  });

  it("should be that of the TextDraw that goes on under an id, and not of the one that had it", () => {
    useDocumentStore.getState().setHidden(["row"], true);

    carryTraces(new Map([["row#2", "row"], ["row#3", "row#2"]]));

    expect([...useDocumentStore.getState().hidden]).toEqual([]);
  });

  it("should start with a copy: shown and free, and with what its code had as far as that is true of it", () => {
    const text = { source: "GetTitle()", value: "Bank" };
    const read = { setters: [EPawnProperty.FONT], arguments: { [EPawnArgument.X]: { source: "HUD_X", value: 0 }, [EPawnArgument.TEXT]: text } };

    useDocumentStore.getState().setHidden(["a", "a2"], true);
    useDocumentStore.getState().setLocked(["a", "a2"], true);
    useExportStore.getState().remember({ a: read, b2: read });

    copyTraces([createTextDraw({ id: "a2", name: "a2", text: "Bank", position: { x: 8, y: 8 } }), createTextDraw({ id: "b2", name: "b2" })], ["a", "b"]);

    expect([...useDocumentStore.getState().hidden]).toEqual(["a"]);
    expect([...useDocumentStore.getState().locked]).toEqual(["a"]);
    expect(useExportStore.getState().settings.read).toEqual({ a: read, a2: { setters: [EPawnProperty.FONT], arguments: { [EPawnArgument.TEXT]: text } } });
  });
});
