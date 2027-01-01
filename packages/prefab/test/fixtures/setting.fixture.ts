import type { ICopy, IDocument, IPiece, ISettingPlace, ITextDraw, TPieceKind, TPieceValue, TPieceValues, TSettingField } from "@satd/model";

import type { IFollowing, IPrefab, ISettling } from "../../src/index.ts";

import { createDocument, createTextDraw, EMemberKind, findSetting, getGiven, listTakers, withGiven } from "@satd/model";
import { createPiece } from "@satd/piece";

import { addSetting, createPieceContent, placePrefab, settleHeld, takeSetting } from "../../src/index.ts";
import { SCREEN } from "./piece.fixture.ts";
import { nameIn } from "./prefab.fixture.ts";



/**
 * @description
 * Name a field of a TextDraw
 *
 * @param id - The id of the TextDraw
 * @param field - The field
 * @returns Where it is
 */
export function onTextDraw(id: string, field: TSettingField): ISettingPlace {
  return { kind: EMemberKind.TEXTDRAW, id, field };
}

/**
 * @description
 * Name something that is set on what is ready-made
 *
 * @param id - The id of its group
 * @param field - Which of its settings
 * @returns Where it is
 */
export function onPiece(id: string, field: string): ISettingPlace {
  return { kind: EMemberKind.GROUP, id, field };
}

/**
 * @description
 * Put something ready-made over everything in a document
 *
 * @param document - The document
 * @param kind - What it is, which its group is called as well
 * @param frame - Where it starts, and how large it is
 * @param values - What of its settings is not as it starts
 * @returns The document with it
 */
export function putPiece(document: IDocument, kind: TPieceKind, frame: readonly [x: number, y: number, width: number, height: number], values: TPieceValues = {}): IDocument {
  const [x, y, width, height] = frame;
  const shape = createPiece(kind, { x, y }, { x: width, y: height }, SCREEN);
  const { groups, textdraws } = createPieceContent({ ...shape, values: { ...shape.values, ...values } }, kind, 0);

  return createDocument({ ...document, textdraws: [...document.textdraws, ...textdraws], groups: [...document.groups, ...groups] });
}

/**
 * @description
 * What is in a card of a shop: a box, a name, a price, a bar that says how much there is, and a button
 */
const DRAWN: IDocument = putPiece(
  putPiece(
    createDocument({
      name: "Card",
      textdraws: [
        createTextDraw({ id: "box", name: "box", position: { x: 275, y: 168 }, textSize: { x: 365, y: 0 }, useBox: true, boxColor: 0x1B2533FF }),
        createTextDraw({ id: "name", name: "name", text: "Pistol", position: { x: 320, y: 220 } }),
        createTextDraw({ id: "price", name: "price", text: "$1,200", position: { x: 320, y: 232 }, color: 0xF2C14EFF }),
      ],
    }),
    "bar",
    [283, 247, 74, 5],
    { full: 80, color: 0xF2C14EFF },
  ),
  "button",
  [283, 257, 74, 17],
  { text: "Buy", color: 0xF2C14EFF, corner: 0 },
);

/**
 * @description
 * The same with its settings: its name, one color for its price, its bar and its button, how full the bar is, and how round the button
 */
const SET: IDocument = [
  [onTextDraw("name", "text"), "Name"],
  [onTextDraw("price", "color"), "Accent"],
  [onPiece("bar", "full"), "Stock"],
  [onPiece("button", "corner"), "Corner"],
].reduce((document, [place, name]) => settle(document, addSetting(document, [place as ISettingPlace], name as string)[0]), DRAWN);

/**
 * @description
 * A prefab of the card
 */
export const CARD: IPrefab = { id: "card", version: 1000, shaped: 1000, origin: { x: 275, y: 168 }, document: settle(SET, takeSetting(SET, [onPiece("bar", "color"), onPiece("button", "color")], "accent")) };

/**
 * @description
 * Tell what a document of the tests has to say to what comes into it
 *
 * @param document - The document
 * @returns What it has to say
 */
export function followIn(document: IDocument): IFollowing {
  return { ...nameIn(document), nameWithin: nameIn };
}

/**
 * @description
 * Bring a document to its rules once it was changed, as the store of the editor does
 *
 * @param before - The document before
 * @param after - The document after
 * @param prefab - The prefab its copies follow, which none do unless given
 * @param settling - What else is asked for with that
 * @returns The document after that
 */
export function settle(before: IDocument, after: IDocument, prefab: IPrefab | null = null, settling: Partial<ISettling> = {}): IDocument {
  return settleHeld(before, after, { toFollowing: followIn, toPrefab: copy => copy.prefab === prefab?.id && copy.version === prefab.version ? prefab : null, ...settling });
}

/**
 * @description
 * Have a copy say that it was given something for a setting
 *
 * @param document - The document
 * @param id - The id of the group of the copy
 * @param setting - The id of the setting
 * @param value - What it was given, or null for what the prefab has
 * @returns The document
 */
export function give(document: IDocument, id: string, setting: string, value: TPieceValue | null): IDocument {
  return { ...document, groups: document.groups.map(group => group.id === id ? { ...group, copy: withGiven(group.copy!, setting, value === null ? null : { value, named: undefined }) } : group) };
}

/**
 * @description
 * Read what a group says of the prefab it is a copy of
 *
 * @param document - The document
 * @param id - The id of the group
 * @returns What it says
 */
export function copyOf(document: IDocument, id: string): ICopy {
  return document.groups.find(group => group.id === id)!.copy!;
}

/**
 * @description
 * Read what a group says of something ready-made
 *
 * @param document - The document
 * @param id - The id of the group
 * @returns What it says
 */
export function pieceOf(document: IDocument, id: string): IPiece {
  return document.groups.find(group => group.id === id)!.piece!;
}

/**
 * @description
 * Find a TextDraw
 *
 * @param document - The document
 * @param id - Its id
 * @returns The TextDraw
 */
export function find(document: IDocument, id: string): ITextDraw {
  return document.textdraws.find(textdraw => textdraw.id === id)!;
}

/**
 * @description
 * List what in the document of a prefab takes a setting of it and has another value than that
 *
 * @param document - The document
 * @returns The ids of the settings, of which there are none as it is to be
 */
export function listApart(document: IDocument): ReadonlyArray<string> {
  return listTakers(document).filter(({ setting, value }) => findSetting(document, setting)?.value !== value).map(({ setting }) => setting);
}

/**
 * @description
 * List what a copy has otherwise than its prefab as the copy is to have it, but for what is its own
 *
 * @param document - The document the copy is in
 * @param id - The id of its group
 * @param prefab - The prefab
 * @returns The parts and the fields that are others
 */
export function listOther(document: IDocument, id: string, prefab: IPrefab): ReadonlyArray<string> {
  const copy = copyOf(document, id);
  const placed = placePrefab(prefab, copy, { nameWithin: nameIn });
  const inside = new Map(document.textdraws.filter(({ part }) => part !== undefined).map(textdraw => [textdraw.part, textdraw]));
  const near = (first: number, second: number): boolean => Math.abs(first - second) < 0.01;

  return [
    ...placed.textdraws.filter(({ id: part }) => !copy.without.includes(part)).flatMap((textdraw) => {
      const own = inside.get(textdraw.id);

      if (own === undefined) {
        return [`-${textdraw.id}`];
      }

      const isSame: Readonly<Record<string, boolean>> = {
        text: own.text === textdraw.text,
        color: own.color === textdraw.color,
        boxColor: own.boxColor === textdraw.boxColor,
        position: near(own.position.x, textdraw.position.x) && near(own.position.y, textdraw.position.y),
        textSize: near(own.textSize.x, textdraw.textSize.x) && near(own.textSize.y, textdraw.textSize.y),
      };

      return Object.keys(isSame).filter(field => isSame[field] === false && own.own?.some(known => known === field) !== true).map(field => `${textdraw.id} ${field}`);
    }),
    ...[...inside.keys()].filter(part => placed.textdraws.every(textdraw => textdraw.id !== part)).map(part => `+${part}`),
  ];
}

/**
 * @description
 * Read what a copy was given for a setting
 *
 * @param document - The document
 * @param id - The id of the group of the copy
 * @param setting - The id of the setting
 * @returns The value, or null where it has it from the prefab
 */
export function givenOf(document: IDocument, id: string, setting: string): TPieceValue | null {
  return getGiven(copyOf(document, id), setting)?.value ?? null;
}
