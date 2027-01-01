import type { IDocument } from "@satd/model";

import type { TCopyChanged } from "../../src/index.ts";

import { createTextDraw, EFont, EOwnField, groupMembers, moveTextDraw, toMembers, withMembers } from "@satd/model";
import { describe, expect, it } from "vitest";

import { ECopyChange, listChanges, putBack, trackCopies } from "../../src/index.ts";
import { BUTTON, draw, edit, nameIn, put, revise, tell } from "../fixtures/prefab.fixture.ts";



const SCREEN = put(draw({ id: "a", name: "a" }), BUTTON, { x: 10, y: 5 });

/**
 * @description
 * Change the copy of the screen in every way there is
 *
 * @returns The screen
 */
function changeAll(): IDocument {
  const own = trackCopies(SCREEN, edit(edit(SCREEN, "label", { text: "Buy", color: 5 }), "back", { color: 5 }));
  const moved = trackCopies(own, { ...own, textdraws: own.textdraws.map(textdraw => textdraw.id === "back" ? moveTextDraw(textdraw, { x: 3, y: 0 }) : textdraw) });
  const without = trackCopies(moved, withMembers(moved, toMembers({ ...moved, textdraws: moved.textdraws.filter(({ id }) => id !== "icon") })));
  const [a, back, label] = without.textdraws;
  const arranged = trackCopies(without, { ...without, textdraws: [a!, label!, back!] });

  return { ...arranged, groups: arranged.groups.map(group => group.copy === undefined ? group : { ...group, copy: { ...group.copy, scale: { x: 2, y: 2 } } }) };
}

describe("what was changed on a copy", () => {
  it("should be listed: of its parts first, then what was taken out, then of all of it", () => {
    expect(listChanges(changeAll(), "Button")).toEqual([
      { kind: ECopyChange.FIELD, part: "label", field: "text" },
      { kind: ECopyChange.FIELD, part: "label", field: "color" },
      { kind: ECopyChange.FIELD, part: "back", field: "position" },
      { kind: ECopyChange.FIELD, part: "back", field: "color" },
      { kind: ECopyChange.WITHOUT, part: "icon" },
      { kind: ECopyChange.ORDER },
      { kind: ECopyChange.SIZE },
    ]);
    expect(listChanges(SCREEN, "Button")).toEqual([]);
    expect(listChanges(SCREEN, "gone")).toEqual([]);
  });

  it("should be put back one by one, and leave the others", () => {
    const back = (changes: ReadonlyArray<TCopyChanged>): ReadonlyArray<TCopyChanged> => listChanges(trackCopies(changeAll(), putBack(changeAll(), "Button", BUTTON, nameIn(changeAll()), changes)), "Button");

    for (const change of listChanges(changeAll(), "Button")) {
      expect(back([change])).toEqual(listChanges(changeAll(), "Button").filter(other => JSON.stringify(other) !== JSON.stringify(change)).toSorted((first, second) => change.kind === ECopyChange.ORDER ? Number(second.kind === ECopyChange.FIELD && second.part === "back") - Number(first.kind === ECopyChange.FIELD && first.part === "back") : 0));
    }
  });

  it("should take its parts out of a group somebody put them in as their order is put back, and leave there what was put in beside them", () => {
    const back = (document: IDocument): string => tell(trackCopies(document, putBack(document, "Button", BUTTON, nameIn(document), [{ kind: ECopyChange.ORDER }])));
    const group = (document: IDocument, ...textdraws: ReadonlyArray<string>): IDocument => trackCopies(document, groupMembers(document, { groups: [], textdraws }, { id: "own", name: "own" }));
    const more = { ...SCREEN, textdraws: SCREEN.textdraws.toSpliced(3, 0, createTextDraw({ id: "badge", name: "badge", group: "Button" })) };

    expect(tell(group(SCREEN, "back"))).toBe("a Button(own(back) label art(icon))");
    expect(back(group(SCREEN, "back"))).toBe(tell(SCREEN));
    expect(tell(group(more, "label", "badge"))).toBe("a Button(back own(label badge) art(icon))");
    expect(back(group(more, "label", "badge"))).toBe("a Button(back label own(badge) art(icon))");
  });

  it("should be put back all at once, for the copy to be as a new one, but for its names and where it stands", () => {
    const all = putBack(changeAll(), "Button", BUTTON, nameIn(changeAll()), listChanges(changeAll(), "Button"));

    expect(tell(all)).toBe(tell(SCREEN));
    expect(all).toEqual(SCREEN);
  });

  it("should leave the copy where it stands as the place of the one part it has left is put back, for what comes back into it after that", () => {
    const moved = trackCopies(SCREEN, { ...SCREEN, textdraws: SCREEN.textdraws.map(textdraw => textdraw.id === "back" ? moveTextDraw(textdraw, { x: 30, y: 7 }) : textdraw) });
    const alone = trackCopies(moved, withMembers(moved, toMembers({ ...moved, textdraws: moved.textdraws.filter(({ id }) => id === "a" || id === "back") })));
    const back = (document: IDocument, change: TCopyChanged): IDocument => trackCopies(document, putBack(document, "Button", BUTTON, nameIn(document), [change]));
    const placed = back(alone, { kind: ECopyChange.FIELD, part: "back", field: "position" });

    expect(placed.groups[0]?.copy?.place).toEqual(SCREEN.groups[0]?.copy?.place);
    expect(back(placed, { kind: ECopyChange.WITHOUT, part: "label" }).textdraws.find(({ id }) => id === "label")?.position).toEqual(SCREEN.textdraws.find(({ id }) => id === "label")?.position);
  });

  it("should have a part as wide as the prefab has it once its font is put back, though the copy was moved while its numbers said something else", () => {
    const picture = trackCopies(SCREEN, edit(SCREEN, "back", { font: EFont.SPRITE, text: "hud:radardisc" }));
    const moved = trackCopies(picture, { ...picture, textdraws: picture.textdraws.map(textdraw => textdraw.group === null ? textdraw : moveTextDraw(textdraw, { x: 20, y: 0 })) });
    const back = trackCopies(moved, putBack(moved, "Button", BUTTON, nameIn(moved), [EOwnField.FONT, EOwnField.TEXT].map(field => ({ kind: ECopyChange.FIELD, part: "back", field }))));

    expect(moved.textdraws.find(({ id }) => id === "back")?.textSize.x).toBe(190);
    expect(back.textdraws.find(({ id }) => id === "back")).toMatchObject({ position: { x: 130, y: 205 }, textSize: { x: 210, y: 0 } });
    expect(listChanges(back, "Button")).toEqual([]);
  });

  it("should not be looked up again where nothing of where a part is was put back", () => {
    const own = trackCopies(SCREEN, edit(SCREEN, "label", { color: 5 }));
    const astray = { ...edit(own, "icon", { position: { x: 1, y: 1 } }) };

    expect(putBack(astray, "Button", BUTTON, nameIn(own), listChanges(own, "Button")).textdraws.at(-1)?.position).toEqual({ x: 1, y: 1 });
  });

  it("should be nothing to put back of a group that is no copy of the prefab, nor to one with nothing in it", () => {
    const changed = changeAll();

    expect(putBack(SCREEN, "Button", { ...BUTTON, id: "b2" }, nameIn(SCREEN), [])).toBe(SCREEN);
    expect(putBack(changed, "Button", revise(BUTTON, () => draw()), nameIn(changed), listChanges(changed, "Button"))).toBe(changed);
  });
});
