import type { IDocument, IGroup, ITextDraw, IVector2, TTextDrawInit } from "@satd/model";

import type { IFollowing, IPrefab, TScaler } from "../../src/index.ts";

import { bringPalettes, createDocument, createTextDraw, EMemberKind, settleColors, toMembers } from "@satd/model";

import { createCopyContent, createPrefab, createUnlikeList, shiftCopies, shiftPart } from "../../src/index.ts";



/**
 * @description
 * A group of a document of the tests
 */
export interface IHeld {

  /**
   * @description
   * Its name, which is its id too
   */
  readonly held: string;

  /**
   * @description
   * What is in it, in the drawing order
   */
  readonly inside: ReadonlyArray<TStanding>;
}

/**
 * @description
 * What stands in a document of the tests: a TextDraw as what it is made with, or a group
 */
export type TStanding = IHeld | TTextDrawInit;

/**
 * @description
 * Hold some things in a group
 *
 * @param held - The name of the group
 * @param inside - What is in it, in the drawing order
 * @returns The group
 */
export function hold(held: string, ...inside: ReadonlyArray<TStanding>): IHeld {
  return { held, inside };
}

/**
 * @description
 * Make a document
 *
 * @param standing - What stands in it, in the drawing order
 * @returns The document, whose groups go by their names
 */
export function draw(...standing: ReadonlyArray<TStanding>): IDocument {
  const [textdraws, groups]: [Array<ITextDraw>, Array<IGroup>] = [[], []];
  const add = (inside: ReadonlyArray<TStanding>, group: string | null): void => inside.forEach((member) => {
    if (!("held" in member)) {
      textdraws.push(createTextDraw({ ...member, group }));

      return;
    }

    groups.push({ id: member.held, name: member.held, group });
    add(member.inside, member.held);
  });

  add(standing, null);

  return createDocument({ name: "Screen", textdraws, groups });
}

/**
 * @description
 * Tell what stands in what in a document
 *
 * @param document - The document
 * @returns The names of the TextDraws, and those of the groups before what is in them in parentheses
 */
export function tell(document: IDocument): string {
  const list = (members: ReturnType<typeof toMembers>): string => members.map(member => member.kind === EMemberKind.TEXTDRAW ? member.textdraw.name : `${member.group.name}(${list(member.members)})`).join(" ");

  return list(toMembers(document));
}

/**
 * @description
 * Give what comes into a document names and ids that are free there: the one it has, and with a number after it otherwise
 *
 * @param document - The document
 * @returns What the document has to say
 */
export function nameIn(document: IDocument): IFollowing {
  const give = (taken: Set<string>) => (name: string) => {
    let free = name;

    for (let count = 2; taken.has(free); count++) {
      free = `${name}${count}`;
    }

    taken.add(free);

    return { id: free, name: free };
  };

  return { nameTextDraw: give(new Set(document.textdraws.map(({ id }) => id))), nameGroup: give(new Set(document.groups.map(({ id }) => id))) };
}

/**
 * @description
 * Put a new copy of a prefab over everything in a document
 *
 * @param document - The document
 * @param prefab - The prefab
 * @param offset - How far from where the prefab stands
 * @returns The document with the copy
 */
export function put(document: IDocument, prefab: IPrefab, offset: IVector2 = { x: 0, y: 0 }): IDocument {
  const { groups, palettes, textdraws } = createCopyContent(prefab);
  const following = nameIn(document);
  const ids = new Map(groups.map(({ id, name }) => [id, following.nameGroup(name)]));

  return settleColors(document, bringPalettes(createDocument({
    name: document.name,
    palettes: document.palettes,
    textdraws: [...document.textdraws, ...textdraws.map(textdraw => ({ ...shiftPart(textdraw, offset), ...following.nameTextDraw(textdraw.name), group: ids.get(textdraw.group ?? "")?.id ?? null }))],
    groups: [...document.groups, ...shiftCopies(groups, offset).map(group => ({ ...group, ...ids.get(group.id), group: ids.get(group.group ?? "")?.id ?? null }))],
  }), palettes));
}

/**
 * @description
 * Change a prefab, as a version of its own
 *
 * @param prefab - The prefab
 * @param change - What is in it then
 * @returns A prefab whose version is one later, and in which places changed too
 */
export function revise(prefab: IPrefab, change: (document: IDocument) => IDocument): IPrefab {
  return { ...prefab, document: change(prefab.document), version: prefab.version + 1, shaped: prefab.version + 1 };
}

/**
 * @description
 * Change one TextDraw of a document
 *
 * @param document - The document
 * @param id - The id of the TextDraw
 * @param change - What is other about it
 * @returns The document
 */
export function edit(document: IDocument, id: string, change: Partial<ITextDraw>): IDocument {
  return { ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === id ? { ...textdraw, ...change } : textdraw) };
}

/**
 * @description
 * List the copies of a document that are not as a prefab, with nothing remembered of them
 *
 * @param document - The document
 * @param prefab - The prefab
 * @param scale - Scales the TextDraws of the prefab to those of a copy, which their numbers alone are unless it is given
 * @returns The ids of their groups
 */
export function listUnlike(document: IDocument, prefab: IPrefab, scale?: TScaler): ReadonlySet<string> {
  return createUnlikeList(prefab, scale === undefined ? {} : { scale })(document);
}

/**
 * @description
 * A button: a box, a text over it, and an icon in a group of its own
 */
export const BUTTON: IPrefab = createPrefab(draw(hold("button", { id: "back", name: "back", position: { x: 100, y: 200 }, textSize: { x: 180, y: 0 }, useBox: true }, { id: "label", name: "label", text: "Button", position: { x: 110, y: 204 } }, hold("art", { id: "icon", name: "icon", position: { x: 160, y: 202 } }))), "button", { id: "b1", name: "Button", now: 1000 });
