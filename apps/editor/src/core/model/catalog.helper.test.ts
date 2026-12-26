import { createDocument, createTextDraw, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useModelStore } from "../../state/model.state.ts";
import { shareCatalog } from "./catalog.helper.ts";
import { getModelName } from "./name.helper.ts";



describe("the catalog of the models people have a name for", () => {
  it("should name models once it is handed over, and none before", () => {
    useModelStore.setState(useModelStore.getInitialState(), true);

    expect(getModelName(411)).toBeNull();

    shareCatalog();

    expect(getModelName(411)).toBe("Infernus");
  });

  it("should have the canvas drawn again only for a document that shows a name", () => {
    const { revision } = useGameStore.getState();

    shareCatalog();

    expect(useGameStore.getState().revision).toBe(revision);

    useDocumentStore.getState().open(createDocument({ name: "Bank", textdraws: [createTextDraw({ id: "a", name: "a", font: EFont.PREVIEW })] }));
    shareCatalog();

    expect(useGameStore.getState().revision).toBe(revision + 1);
  });
});
