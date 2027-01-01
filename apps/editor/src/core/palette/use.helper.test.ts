import { createDocument, createTextDraw, EPieceKind, PIECE_SETTINGS, withGiven, withNamedColor } from "@satd/model";
import { settleSettings } from "@satd/prefab";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { nest } from "../../test/groups.ts";
import { follow, GILDED, keepPalettes, openPainted, SHOP } from "../../test/palettes.ts";
import { editPiece } from "../../test/pieces.ts";
import { editCopies, knowPrefabs } from "../../test/prefabs.ts";
import { editPrefabAlone, makeCard } from "../../test/settings.ts";
import { leaveFor } from "../../test/tabs.ts";
import { followPieces } from "../piece/color.helper.ts";
import { describeUse } from "./use.helper.ts";



/**
 * @description
 * Tell how often a color of the palette of the tests is used
 *
 * @param color - The color
 * @returns How often
 */
const use = (color: string): string => describeUse(useDocumentStore.getState().history.present.state, follow(color));

describe("how often a color of a palette is used", () => {
  it("should be counted by colors and not by TextDraws, with any alpha", () => {
    openPainted([
      { id: "Title", ...GILDED },
      { id: "Buy", useBox: true, boxColor: 0xF2C14EFF, color: 0x10141F80, named: { boxColor: follow("gold"), color: follow("ink", 0x80) } },
    ]);

    expect(["gold", "ink", "mint"].map(use)).toEqual(["Used 2 times here", "Used once here", "Not used here"]);
  });

  it("should be one for each color something ready-made is set to, whatever number of parts has it, and one more for a part it was given by hand", () => {
    openPainted([]);
    keepPalettes(SHOP);
    editPiece(EPieceKind.BUTTON);
    followPieces({ action: "Paint", setting: PIECE_SETTINGS.button[2]! }, follow("gold"));
    followPieces({ action: "Paint", setting: PIECE_SETTINGS.button[1]! }, follow("ink"));
    expect(["gold", "ink"].map(use)).toEqual(["Used once here", "Used once here"]);

    useDocumentStore.getState().change("Paint", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "button_fill" ? withNamedColor(textdraw, "color", follow("ink")) : textdraw) }));
    expect(["gold", "ink"].map(use)).toEqual(["Used once here", "Used 2 times here"]);

    editPiece(EPieceKind.GRADIENT);
    followPieces({ action: "Paint", setting: PIECE_SETTINGS.gradient[0]! }, follow("gold"));
    expect(use("gold")).toBe("Used once here");
  });

  it("should be one for a setting of a prefab, whatever number of things takes it, and what is drawn of a copy", () => {
    const card = makeCard();
    const named = { ...card.document, palettes: [SHOP], settings: card.document.settings?.map(setting => setting.id === "accent" ? { ...setting, named: follow("gold") } : setting) };

    editPrefabAlone({ ...card, document: settleSettings(card.document, named) });
    expect(use("gold")).toBe("Used once here");

    useProjectStore.setState({ prefab: null });
    keepPalettes(SHOP);
    knowPrefabs(card);
    editCopies({ ...nest("other"), palettes: [SHOP] }, card, 0);
    useDocumentStore.getState().change("Give", document => ({ ...document, groups: document.groups.map(group => group.copy === undefined ? group : { ...group, copy: withGiven(group.copy, "accent", { value: 0xF2C14EFF, named: follow("gold") }) }) }));

    const drawn = useDocumentStore.getState().history.present.state.textdraws.filter(textdraw => textdraw.named?.color?.color === "gold");

    expect(drawn.length).toBeGreaterThan(2);
    expect(use("gold")).toBe(`Used ${drawn.length} times here`);
  });

  it("should tell of the other projects that are open where any of them uses it", () => {
    openPainted([{ id: "Title", ...GILDED }]);
    leaveFor(createDocument({ name: "Bank", textdraws: ["A", "B"].map(name => createTextDraw({ id: name, name, color: 0x10141FFF, named: { color: follow("ink") } })), palettes: [SHOP] }));

    expect(["gold", "ink"].map(use)).toEqual(["Not used here, 1 in other tabs", "Used 2 times here"]);
  });
});
