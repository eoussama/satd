import type { TNullable } from "@eoussama/core";

import type { ISheetArranged, ISheetChange, ISheetGroup, ISheetKnown, ISheetOutline, ISheetPlannedGroup, ISheetPlannedRule, ISheetRange, ISheetSlot, TSheetPlanned } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { EMemberKind, MAX_GROUP_DEPTH } from "@satd/model";

import { ESheetProperty, ESheetTokenKind, ESheetValueKind } from "../enums/index.ts";
import { findAttachedStart, getSlotIndent, insertSheetRule, removeSheetDeclaration, removeSheetRule } from "./block.helper.ts";
import { applySheetChanges, composeSheetChanges } from "./change.helper.ts";
import { toDerivedId } from "./id.helper.ts";
import { findLineEnd, findLineStart, getIndent, getIndentUnit, getLineEnding, isBlank, skipLineEnding } from "./line.helper.ts";
import { formatSheetName } from "./name.helper.ts";
import { formatSheetGroupHead } from "./print.helper.ts";
import { findStayingPlaces } from "./rising.helper.ts";
import { parseSheet } from "./sheet.helper.ts";
import { formatSheetText, readSheetText } from "./text.helper.ts";
import { tokenizeSheet } from "./token.helper.ts";



/*
 * Putting the rules and the groups of a text where they are to stand, and leaving all the rest of the text as it is written.
 *
 * It is done in passes, each over all of the text, and each only when there is something for it to do:
 *
 * 1. What is gone is taken out. A group goes whole when every TextDraw in it is gone.
 * 2. A group that is taken apart loses its at-word, its declarations and its brace, and what is in it comes one step back to the left.
 * 3. What stands elsewhere is moved, a group with everything in it, and what is new is put in.
 * 4. A named value that would come to stand in a new group goes above it, and so does a closing brace too many, which would close it.
 *    A rule that shares its line gets a line of its own.
 * 5. A new group is written around what is in it, which goes one step to the right. A group that is called otherwise gets its new name.
 *
 * What the rules say is not looked at here. A rule that leaves a group or comes into one is brought to its TextDraw afterward (edit.helper.ts).
 * A text that cannot be brought there, as one with braces missing, gives nothing, and is for the caller to print anew.
 */

/**
 * @description
 * A rule of the text while it is arranged
 */
interface IRuleBlock {

  /**
   * @description
   * What tells it from a group
   */
  readonly kind: typeof EMemberKind.TEXTDRAW;

  /**
   * @description
   * What it is planned as, or null when its TextDraw is gone
   */
  readonly plan: TNullable<ISheetPlannedRule>;

  /**
   * @description
   * Where it stands
   */
  at: ISheetRange;
}

/**
 * @description
 * A group of the text while it is arranged
 */
interface IGroupBlock {

  /**
   * @description
   * What tells it from a rule
   */
  readonly kind: typeof EMemberKind.GROUP;

  /**
   * @description
   * What it is planned as, or null when it is gone, or was none of the document to begin with
   */
  readonly plan: TNullable<ISheetPlannedGroup>;

  /**
   * @description
   * Whether no TextDraw ever stood in it. Such a group stays as the user typed it.
   */
  readonly isBare: boolean;

  /**
   * @description
   * Where it stands
   */
  at: ISheetGroup;

  /**
   * @description
   * What stands right in it, in the order of the text
   */
  members: Array<TBlock>;
}

/**
 * @description
 * What stands in a text, or in a group of it
 */
type TBlock = IGroupBlock | IRuleBlock;

/**
 * @description
 * What stands somewhere: a group, or the text itself for what stands in none
 */
type THolder = Pick<IGroupBlock, "members"> & { readonly at: TNullable<ISheetGroup>; readonly plan: TNullable<ISheetPlannedGroup> };

/**
 * @description
 * A text while it is arranged
 */
interface IArranging {

  /**
   * @description
   * The text as it was given
   */
  readonly source: string;

  /**
   * @description
   * What ends a line of it
   */
  readonly ending: string;

  /**
   * @description
   * What it indents by
   */
  readonly unit: string;

  /**
   * @description
   * What stands in it
   */
  readonly root: THolder;

  /**
   * @description
   * The text as it is by now
   */
  text: string;

  /**
   * @description
   * What was replaced so far
   */
  changes: ReadonlyArray<ISheetChange>;

  /**
   * @description
   * The text as it parses, or null when it was changed since
   */
  outline: TNullable<ISheetOutline>;

  /**
   * @description
   * Where its comments stand
   */
  comments: ReadonlyArray<ISheetRange>;
}

/**
 * @description
 * Something that is to stand in a group or outside every group, with what is written for it already
 */
interface IArrival {

  /**
   * @description
   * What it is planned as: a rule, or a group that is written already
   */
  readonly plan: TSheetPlanned;

  /**
   * @description
   * What is written for it, or null for a rule that is yet to be
   */
  readonly block: TNullable<TBlock>;
}

/**
 * @description
 * Take the rules and the groups of an outline as what stands in what
 *
 * @param outline - The outline
 * @param plan - What is to stand in the text
 * @returns What stands outside every group, with everything else in there
 */
function toRoot(outline: ISheetOutline, plan: ReadonlyArray<TSheetPlanned>): THolder {
  const rules = new Map<number, ISheetPlannedRule>();
  const groups = new Map<number, ISheetPlannedGroup>();

  /**
   * @description
   * Note which rule and which group each thing that is planned is written as
   *
   * @param planned - What is planned
   */
  const note = (planned: ReadonlyArray<TSheetPlanned>): void => {
    for (const entry of planned) {
      if (entry.kind === EMemberKind.TEXTDRAW) {
        rules.set(entry.from ?? -1, entry);
      }
      else {
        groups.set(entry.from ?? -1, entry);
        note(entry.members);
      }
    }
  };

  note(plan);

  const root: THolder = { at: null, plan: null, members: [] };
  const holders = outline.groups.map((at, index): IGroupBlock => ({ kind: EMemberKind.GROUP, plan: groups.get(index) ?? null, isBare: at.id === null, at, members: [] }));

  holders.forEach(block => (holders[block.at.parent ?? -1] ?? root).members.push(block));
  outline.rules.forEach((at, index) => (holders[at.group ?? -1] ?? root).members.push({ kind: EMemberKind.TEXTDRAW, plan: rules.get(index) ?? null, at }));
  [root, ...holders].forEach(({ members }) => members.sort((first, second) => first.at.start - second.at.start));

  return root;
}

/**
 * @description
 * List the blocks among some, and those in the groups among them, in the order of the text
 *
 * @param blocks - The blocks
 * @returns All of them
 */
function listBlocks(blocks: ReadonlyArray<TBlock>): Array<TBlock> {
  return blocks.flatMap(block => block.kind === EMemberKind.GROUP ? [block, ...listBlocks(block.members)] : [block]);
}

/**
 * @description
 * Check if a block is a group
 *
 * @param block - The block
 * @returns True if it is, false for a rule
 */
function isGroup(block: TBlock): block is IGroupBlock {
  return block.kind === EMemberKind.GROUP;
}

/**
 * @description
 * Check if a block still says something of the document: a rule whose TextDraw is there, or a group with such a rule in it
 *
 * @param block - The block
 * @returns True if it does, false when all of it is gone
 */
function isLeft(block: TBlock): boolean {
  return isGroup(block) ? block.members.some(isLeft) : block.plan !== null;
}

/**
 * @description
 * Find where everything stands in the text as it is by now
 *
 * @param work - The text that is arranged
 * @returns True once everything is found, false when the text does not have what it should, as after a brace went missing
 */
function locate(work: IArranging): boolean {
  if (work.outline !== null) {
    return true;
  }

  const { outline } = parseSheet(work.text);
  const blocks = listBlocks(work.root.members);
  const [groups, rules] = [blocks.filter(isGroup), blocks.filter((block): block is IRuleBlock => !isGroup(block))];

  if (groups.length !== outline.groups.length || rules.length !== outline.rules.length) {
    return false;
  }

  groups.forEach((block, index) => {
    block.at = outline.groups[index] ?? block.at;
  });
  rules.forEach((block, index) => {
    block.at = outline.rules[index] ?? block.at;
  });

  work.outline = outline;
  work.comments = tokenizeSheet(work.text).tokens.filter(token => token.kind === ESheetTokenKind.COMMENT);

  return true;
}

/**
 * @description
 * Make changes to the text that is arranged
 *
 * @param work - The text that is arranged
 * @param changes - The changes, told against the text as it is by now
 */
function make(work: IArranging, changes: ReadonlyArray<ISheetChange>): void {
  work.changes = composeSheetChanges(work.source, work.changes, changes);
  work.text = applySheetChanges(work.text, changes);
  work.outline = null;
}

/**
 * @description
 * Take parts out of the text, each with the comment lines right above it. Of the blank lines around several that go together one stays.
 *
 * @param work - The text that is arranged
 * @param ranges - Where the parts stand, none in another
 * @returns What to take out, and each part as it is written, both in the order of the text
 */
function takeRanges(work: IArranging, ranges: ReadonlyArray<ISheetRange>): readonly [gaps: Array<ISheetChange>, texts: Array<string>] {
  const { comments, text: source } = work;
  const texts: Array<string> = [];
  const gaps: Array<ISheetChange> = [];
  let current = source;

  // From the last to the first: each is taken out of the text as the ones after it leave it, and told as in the text there was.
  for (const range of ranges.toSorted((first, second) => second.start - first.start)) {
    const { change, text } = removeSheetRule(current, comments, range);
    let { end } = change;

    // One that shares its line is given without what the line is indented by.
    texts.push(change.start === range.start ? `${getIndent(source, range.start)}${text}` : text);
    current = `${current.slice(0, change.start)}${current.slice(change.end)}`;

    for (let gap = gaps.at(-1); gap !== undefined && end > gap.start; gap = gaps.at(-1)) {
      end = gap.end + end - gap.start;
      gaps.pop();
    }

    gaps.push({ start: change.start, end, text: "" });
  }

  return [gaps.reverse(), texts.reverse()];
}

/**
 * @description
 * Take blocks out of the text, each with the comment lines right above it. Of the blank lines around several that go together one stays.
 *
 * @param work - The text that is arranged
 * @param blocks - The blocks, none in another
 * @returns What to take out, and each block as it is written
 */
function takeBlocks(work: IArranging, blocks: ReadonlyArray<TBlock>): readonly [gaps: Array<ISheetChange>, texts: ReadonlyMap<TBlock, string>] {
  const sorted = blocks.toSorted((first, second) => first.at.start - second.at.start);
  const [gaps, texts] = takeRanges(work, sorted.map(({ at }) => at));

  return [gaps, new Map(sorted.map((block, index) => [block, texts[index] ?? ""]))];
}

/**
 * @description
 * Take out what is gone: the rules of the TextDraws that are, and the groups that have none left
 *
 * @param work - The text that is arranged
 * @returns Whether there was anything to take out, or null when the text cannot be arranged
 */
function removeGone(work: IArranging): TNullable<boolean> {
  const gone = (holder: Pick<IGroupBlock, "members">): Array<TBlock> => holder.members.flatMap((block) => {
    if (isLeft(block) || (isGroup(block) && block.isBare)) {
      return isGroup(block) ? gone(block) : [];
    }

    return [block];
  });
  const blocks = gone(work.root);

  if (blocks.length === 0) {
    return false;
  }

  if (!locate(work)) {
    return null;
  }

  const taken = new Set(blocks);
  const clear = (holder: Pick<IGroupBlock, "members">): void => {
    holder.members = holder.members.filter(block => !taken.has(block));
    holder.members.filter(isGroup).forEach(clear);
  };

  make(work, takeBlocks(work, blocks)[0]);
  clear(work.root);

  return true;
}

/**
 * @description
 * Work out what to replace in the text to take a group apart. Its at-word, its name, its declarations and its brace go, and its comments stay.
 *
 * @param work - The text that is arranged
 * @param group - The group, which has something in it
 * @returns What to replace
 */
function unwrap(work: IArranging, group: IGroupBlock): Array<ISheetChange> {
  const { comments, ending, text: source, unit } = work;
  const { at, members } = group;
  const [first, last] = [members[0]?.at.start ?? at.end, members.at(-1)?.at.end ?? at.end];
  const own = getIndent(source, at.start);
  const attached = findAttachedStart(source, comments, first);
  const start = attached > at.open && isBlank(source.slice(findLineStart(source, attached), attached)) ? attached : first;
  const inner = findLineStart(source, start) > at.open ? getIndent(source, start) : `${own}${unit}`;
  const close = at.closed ? at.end - 1 : at.end;
  const inLead = at.declarations.filter(declaration => declaration.end <= start);

  // What is left between the brace and the first block is comments, on lines of their own again.
  const lead = applySheetChanges(source, [{ start: 0, end: at.open + 1, text: "" }, ...inLead.map(declaration => removeSheetDeclaration(source, declaration)), { start, end: source.length, text: "" }]);
  const lines = lead.trim() === "" ? [] : lead.trim().split(/\r\n|[\r\n]/).map((line, index) => index === 0 || line.trim() === "" ? line.trim() : `${own}${line.startsWith(inner) ? line.slice(inner.length) : line.trimStart()}`);
  const isParted = /(?:\r\n|[\r\n])[ \t]*(?:\r\n|[\r\n])[ \t]*$/.test(lead);
  const changes: Array<ISheetChange> = [{ start: at.start, end: start, text: lines.length === 0 ? "" : `${lines.join(ending)}${ending}${isParted ? ending : ""}${own}` }];

  // A declaration can stand between two rules as well.
  changes.push(...at.declarations.filter(declaration => declaration.start > start).map(declaration => removeSheetDeclaration(source, declaration)));

  if (inner.length > own.length && inner.startsWith(own)) {
    for (let line = skipLineEnding(source, findLineEnd(source, start)); line < close && line > 0; line = skipLineEnding(source, findLineEnd(source, line))) {
      if (source.startsWith(inner, line)) {
        changes.push({ start: line + own.length, end: line + inner.length, text: "" });
      }

      if (findLineEnd(source, line) === source.length) {
        break;
      }
    }
  }

  // The brace goes with the blanks and the line ends before it, back to the last thing that stays.
  const tail = at.declarations.filter(declaration => declaration.start > last).reduce((rest, { end, start: from }) => `${rest.slice(0, from - last)}${" ".repeat(end - from)}${rest.slice(end - last)}`, source.slice(last, close));
  const behind = source.slice(at.end, findLineEnd(source, at.end));

  changes.push({ start: last + tail.trimEnd().length, end: at.end, text: isBlank(behind) || tail.trim() === "" ? "" : `${ending}${own}` });

  return changes;
}

/**
 * @description
 * Take apart the groups that are gone while something in them is still there, the outermost of them
 *
 * @param work - The text that is arranged
 * @returns Whether there was any, or null when the text cannot be arranged
 */
function openGone(work: IArranging): TNullable<boolean> {
  const gone = listBlocks(work.root.members).filter((block): block is IGroupBlock => isGroup(block) && block.plan === null && !block.isBare);
  const inside = new Set(gone.flatMap(group => listBlocks(group.members)));
  const groups = gone.filter(group => !inside.has(group));

  if (groups.length === 0) {
    return false;
  }

  if (!locate(work)) {
    return null;
  }

  const opened = new Set<TBlock>(groups);
  const open = (holder: Pick<IGroupBlock, "members">): void => {
    holder.members = holder.members.flatMap(block => isGroup(block) && opened.has(block) ? block.members : [block]);
    holder.members.filter(isGroup).forEach(open);
  };

  // A declaration of a group can be the last thing on a line that comes one step back.
  make(work, groups.flatMap(group => unwrap(work, group)));
  open(work.root);

  return true;
}

/**
 * @description
 * List what is to stand right in a group or outside every group while no new group is written yet: what is in a new one stands there by itself
 *
 * @param planned - What is planned there
 * @param blocks - What is written for each thing that is planned
 * @returns Each rule, and each group that is written, in their order
 */
function listArrivals(planned: ReadonlyArray<TSheetPlanned>, blocks: ReadonlyMap<TSheetPlanned, TBlock>): Array<IArrival> {
  return planned.flatMap((plan) => {
    const block = blocks.get(plan) ?? null;

    return plan.kind === EMemberKind.GROUP && block === null ? listArrivals(plan.members, blocks) : [{ plan, block }];
  });
}

/**
 * @description
 * What is to stand in a group or outside every group, and what of it stands there already
 */
interface IOrder {

  /**
   * @description
   * The group, or the text itself
   */
  readonly holder: THolder;

  /**
   * @description
   * What is to stand there, in its order
   */
  readonly arrivals: ReadonlyArray<IArrival>;

  /**
   * @description
   * The indexes of what stands there already and stays where it is
   */
  readonly staying: ReadonlySet<number>;
}

/**
 * @description
 * List the groups around a block, the nearest first
 *
 * @param around - The group each block stands in
 * @param block - The block
 * @returns The groups
 */
function listAround(around: ReadonlyMap<THolder | TBlock, IGroupBlock>, block: THolder | TBlock): Array<THolder | TBlock> {
  const groups: Array<IGroupBlock> = [];

  for (let group = around.get(block); group !== undefined; group = around.get(group)) {
    groups.push(group);
  }

  return groups;
}

/**
 * @description
 * Tell what of all that stands elsewhere can be moved at once: nothing goes into itself, and what is in something that moves,
 * or goes into it, waits for the next time
 *
 * @param orders - What is to stand in each group
 * @param around - The group each block stands in
 * @returns The blocks to move now
 */
function pickMoving(orders: ReadonlyArray<IOrder>, around: ReadonlyMap<THolder | TBlock, IGroupBlock>): Set<TBlock> {
  const moving = orders.flatMap(({ arrivals, holder, staying }) => arrivals.flatMap(({ block }, index) => {
    return staying.has(index) || block === null ? [] : [{ block, outside: listAround(around, block), goal: [holder, ...listAround(around, holder)] }];
  }));
  const picked = new Set<TBlock>();
  const goals = new Set<THolder | TBlock>();

  for (const { block, goal, outside } of moving.sort((first, second) => first.outside.length - second.outside.length)) {
    if (![...goal, ...outside].some(group => group === block || picked.has(group as TBlock)) && !goals.has(block)) {
      picked.add(block);
      goal.forEach(group => goals.add(group));
    }
  }

  return picked;
}

/**
 * @description
 * Put what stands elsewhere where it is to stand, and what is new where it belongs
 *
 * @param work - The text that is arranged
 * @param plan - What is to stand in the text
 * @param touched - The places among the rules of the ones that were moved, which are the ones to go around the others
 * @returns Whether there was anything to move or to put in, or null when the text cannot be arranged
 */
function moveBlocks(work: IArranging, plan: ReadonlyArray<TSheetPlanned>, touched: ReadonlySet<number>): TNullable<boolean> {
  const blocks = listBlocks(work.root.members);
  const groups = blocks.filter(isGroup);
  const written = new Map<TSheetPlanned, TBlock>(blocks.flatMap(block => block.plan === null ? [] : [[block.plan, block] as const]));
  const isTouched = (block: TBlock): boolean => isGroup(block) ? block.members.every(isTouched) : touched.has(block.plan?.from ?? -1);

  const orders = [work.root, ...groups.filter(group => group.plan !== null)].map((holder): IOrder => {
    const arrivals = listArrivals(holder.plan?.members ?? plan, written);
    const places = new Map(holder.members.map((block, index) => [block, index]));
    const moved = new Set(arrivals.flatMap(({ block }, index) => block !== null && isTouched(block) ? [index] : []));

    return { holder, arrivals, staying: findStayingPlaces(arrivals.map(({ block }) => block === null ? -1 : places.get(block) ?? -1), moved) };
  });

  if (orders.every(({ arrivals, staying }) => arrivals.length === staying.size)) {
    return false;
  }

  if (!locate(work)) {
    return null;
  }

  const { comments, ending, text: source, unit } = work;
  const around = new Map<THolder | TBlock, IGroupBlock>(groups.flatMap(group => group.members.map(block => [block, group] as const)));
  const moving = pickMoving(orders, around);
  const [gaps, texts] = takeBlocks(work, [...moving]);
  const insertions: Array<ISheetChange> = [];
  const next = new Map<THolder, Array<TBlock>>([work.root, ...groups].map(holder => [holder, holder.members.filter(block => !moving.has(block))]));

  /**
   * @description
   * Write a block for the place it is put in
   *
   * @param block - The block, which is new when it was not taken out
   * @param indent - What its new place is indented by
   * @returns The block, indented for it
   */
  const write = (block: TBlock, indent: string): string => {
    const text = texts.get(block);
    const own = getIndent(source, block.at.start);

    return text === undefined
      ? `${indent}${formatSheetName(block.plan?.name ?? "")} {${ending}${indent}}`
      : text.split(/\r\n|[\r\n]/).map(line => line.startsWith(own) && !isBlank(line) ? `${indent}${line.slice(own.length)}` : line).join(ending);
  };

  for (const { arrivals, holder, staying } of orders) {
    const members = next.get(holder) ?? [];
    let run: Array<TBlock> = [];
    let last: TNullable<TBlock> = null;

    // What goes into something that moves is put in once that stands where it goes.
    if ([holder, ...listAround(around, holder)].some(group => moving.has(group as TBlock))) {
      continue;
    }

    for (const [index, { block, plan: planned }] of [...arrivals.entries(), [arrivals.length, { block: null, plan: null }] as const]) {
      const isEnd = planned === null;
      const stays = isEnd || staying.has(index);

      if (!stays && (block === null || moving.has(block))) {
        run.push(block ?? { kind: EMemberKind.TEXTDRAW, plan: planned as ISheetPlannedRule, at: { start: 0, end: 0 } });
      }
      else if (stays) {
        // They go right after the block before them, or else right before the one after them. With neither they are all there is.
        const slot: ISheetSlot = { after: last?.at ?? null, before: last === null ? block?.at ?? null : null, within: holder.at };
        const indent = getSlotIndent(source, slot, unit);
        const text = run.map(entry => write(entry, indent)).join(`${ending}${ending}`);
        const isAlone = last === null && block === null && holder.at === null;

        if (run.length > 0) {
          insertions.push(isAlone ? { ...insertSheetRule(applySheetChanges(source, gaps), [], slot, text, ending), start: source.length, end: source.length } : insertSheetRule(source, comments, slot, text, ending));
          members.splice(last !== null ? members.indexOf(last) + 1 : block !== null ? members.indexOf(block) : members.length, 0, ...run);
        }

        run = [];
        last = block;
      }
    }
  }

  make(work, [...gaps, ...insertions]);
  next.forEach((members, holder) => {
    holder.members = members;
  });

  return true;
}

/**
 * @description
 * A group that is to be written, with the first and the last of the blocks it is written around
 */
interface IWrap {

  /**
   * @description
   * The group
   */
  readonly plan: ISheetPlannedGroup;

  /**
   * @description
   * How many new groups are around it
   */
  readonly depth: number;

  /**
   * @description
   * The first block in it
   */
  readonly first: TBlock;

  /**
   * @description
   * The last block in it
   */
  readonly last: TBlock;
}

/**
 * @description
 * List the groups that are to be written, each before those in it
 *
 * @param planned - What is planned
 * @param written - What is written for each thing that is planned
 * @param depth - How many new groups are around it, none unless given
 * @returns The groups, each with what it goes around
 */
function listWraps(planned: ReadonlyArray<TSheetPlanned>, written: ReadonlyMap<TSheetPlanned, TBlock>, depth: number = 0): Array<IWrap> {
  return planned.flatMap((plan) => {
    if (plan.kind === EMemberKind.TEXTDRAW) {
      return [];
    }

    if (written.has(plan)) {
      return listWraps(plan.members, written);
    }

    const inside = listArrivals(plan.members, written);
    const [first, last] = [inside[0]?.block ?? null, inside.at(-1)?.block ?? null];

    return first === null || last === null ? [] : [{ plan, depth, first, last }, ...listWraps(plan.members, written, depth + 1)];
  });
}

/**
 * @description
 * Find the id a group writes, one that was refused as a group above has it included: it counts once that one is gone
 *
 * @param source - The text
 * @param group - The group
 * @returns The id, or null when it writes none
 */
function readClaim(source: string, group: ISheetGroup | undefined): TNullable<string> {
  const value = group?.declarations.filter(({ property, values }) => property === ESheetProperty.ID && values[0]?.kind === ESheetValueKind.TEXT).at(-1)?.values[0];

  return isDefined(value) ? readSheetText(source, value.start).value : null;
}

/**
 * @description
 * Tell which groups have to write their id: those whose name, or the id they write, gives them another among the ones above them
 *
 * @param source - The text as it was given
 * @param planned - What is planned
 * @param outline - The outline of the text as it was given, for the ids that are written in it
 * @returns The groups that have to
 */
function findUnnamed(source: string, planned: ReadonlyArray<TSheetPlanned>, outline: ISheetOutline): Set<ISheetPlannedGroup> {
  const [taken, cursors, unnamed] = [new Set<string>(), new Map<string, number>(), new Set<ISheetPlannedGroup>()];

  /**
   * @description
   * Go through some of what is planned, a group before what is in it
   *
   * @param entries - What is planned
   */
  const go = (entries: ReadonlyArray<TSheetPlanned>): void => {
    for (const plan of entries.filter(entry => entry.kind === EMemberKind.GROUP)) {
      const claim = readClaim(source, outline.groups[plan.from ?? -1]);

      if ((claim !== null && !taken.has(claim) ? claim : toDerivedId(plan.name, taken, cursors)) !== plan.id) {
        unnamed.add(plan);
      }

      taken.add(plan.id);
      go(plan.members);
    }
  };

  go(planned);

  return unnamed;
}

/**
 * @description
 * List what stands in a part of the text outside every block and says nothing, line by line, as a closing brace too many and what is left of a rule after it.
 * In a group it would say something: the brace would close it, and a declaration would be one it shares.
 * Only what is between the blocks there is looked at, which is next to nothing however long the text is.
 *
 * @param work - The text that is arranged, in which everything is found
 * @param part - The part of the text
 * @param statements - What stands outside every block and does say something
 * @returns Where it stands, in the order of the text
 */
function listLoose(work: IArranging, part: ISheetRange, statements: ReadonlyArray<ISheetRange>): Array<ISheetRange> {
  const { root, text: source } = work;
  const known = [...statements, ...root.members.map(({ at }) => at)].filter(({ end, start }) => end > part.start && start < part.end).toSorted((first, second) => first.start - second.start);
  const loose: Array<ISheetRange> = [];
  let from = part.start;

  for (const next of [...known, { start: part.end, end: part.end }]) {
    let last: TNullable<{ readonly start: number; end: number }> = null;

    for (const token of tokenizeSheet(source.slice(from, next.start)).tokens) {
      const [start, end] = [from + token.start, from + token.end];

      if (token.kind === ESheetTokenKind.COMMENT) {
        continue;
      }

      if (last !== null && start <= findLineEnd(source, last.end)) {
        last.end = end;
      }
      // A semicolon by itself is nothing wherever it stands.
      else if (source.slice(start, end) !== ";") {
        last = { start, end };
        loose.push(last);
      }
    }

    from = Math.max(from, next.end);
  }

  return loose;
}

/**
 * @description
 * Make room for the groups that are to be written: what they go around gets lines of its own, and what stands in no group goes above the group
 * it would come to stand in: a named value, a palette, the name of the document, and what cannot be read, as a closing brace too many, which would close it
 *
 * @param work - The text that is arranged
 * @param wraps - The groups that are to be written
 * @returns Whether there was anything in the way, or null when the text cannot be arranged
 */
function makeRoom(work: IArranging, wraps: ReadonlyArray<IWrap>): TNullable<boolean> {
  if (wraps.length === 0) {
    return false;
  }

  if (!locate(work) || work.outline === null) {
    return null;
  }

  const { comments, ending, outline, text: source } = work;
  const isFree = (rest: string): boolean => /^[ \t]*(?:\/\/.*|\/\*.*\*\/[ \t]*)?$/.test(rest);
  const said = [...outline.definitions, ...outline.palettes, ...isNil(outline.name) ? [] : [outline.name]];
  // The line is broken in the place of the blanks there, once between two groups that share it, and where one starts with another.
  const breaks = new Map<number, ISheetChange>();

  for (const { first, last } of wraps) {
    const lineStart = findLineStart(source, first.at.start);
    const ahead = source.slice(lineStart, first.at.start);
    const behind = source.slice(last.at.end, findLineEnd(source, last.at.end));
    const indent = getIndent(source, first.at.start);

    if (!isBlank(ahead)) {
      const start = lineStart + ahead.trimEnd().length;

      breaks.set(start, { start, end: first.at.start, text: `${ending}${indent}` });
    }

    if (!isFree(behind)) {
      breaks.set(last.at.end, { start: last.at.end, end: last.at.end + (/^[ \t]*/.exec(behind)?.[0].length ?? 0), text: `${ending}${indent}` });
    }
  }

  const changes = [...breaks.values()];

  for (const { first, last } of changes.length > 0 ? [] : wraps.filter(({ depth }) => depth === 0)) {
    const part = { start: findLineStart(source, findAttachedStart(source, comments, first.at.start)), end: last.at.end };
    // One goes with the comment behind it.
    const inside = [...said.filter(({ start }) => start >= part.start && start < part.end), ...listLoose(work, part, said)]
      .map(({ end, start }) => ({ start, end: isFree(source.slice(end, findLineEnd(source, end))) ? findLineEnd(source, end) : end }));

    if (inside.length > 0) {
      const [gaps, texts] = takeRanges(work, inside);

      changes.push({ start: part.start, end: part.start, text: `${texts.join(ending)}${ending}${ending}` }, ...gaps);
    }
  }

  if (changes.length === 0) {
    return false;
  }

  make(work, changes);

  return true;
}

/**
 * @description
 * Write the groups that are new around what is in them, and the names and the ids of those that are called otherwise
 *
 * @param work - The text that is arranged
 * @param wraps - The groups that are to be written
 * @param unnamed - The groups that have to write their id
 * @returns Whether the text could be arranged
 */
function writeGroups(work: IArranging, wraps: ReadonlyArray<IWrap>, unnamed: ReadonlySet<ISheetPlannedGroup>): boolean {
  const named = listBlocks(work.root.members).filter(isGroup).flatMap(block => block.plan !== null && (unnamed.has(block.plan) || (block.at.name ?? "") !== block.plan.name) ? [{ block, plan: block.plan }] : []);

  if (wraps.length === 0 && named.length === 0) {
    return true;
  }

  if (!locate(work)) {
    return false;
  }

  const { comments, ending, text: source, unit } = work;
  const [heads, feet, steps]: ReadonlyArray<Array<ISheetChange>> = [[], [], []];
  const toLine = ({ id }: ISheetPlannedGroup): string => `${ESheetProperty.ID}: ${formatSheetText(id)};`;

  for (const { depth, first, last, plan } of wraps) {
    const top = findLineStart(source, findAttachedStart(source, comments, first.at.start));
    const bottom = findLineEnd(source, last.at.end);
    const indent = `${getIndent(source, first.at.start)}${unit.repeat(depth)}`;
    const claim = unnamed.has(plan) ? `${indent}${unit}${toLine(plan)}${ending}${ending}` : "";

    heads?.push({ start: top, end: top, text: `${indent}${formatSheetGroupHead(plan.name)} {${ending}${claim}` });
    // The one inside ends before the one around it does.
    feet?.unshift({ start: bottom, end: bottom, text: `${ending}${indent}}` });

    for (let line = top; line < bottom; line = skipLineEnding(source, findLineEnd(source, line))) {
      if (!isBlank(source.slice(line, findLineEnd(source, line)))) {
        steps?.push({ start: line, end: line, text: unit });
      }

      if (findLineEnd(source, line) >= bottom) {
        break;
      }
    }
  }

  for (const { block, plan } of named) {
    const { at } = block;
    const own = at.declarations.findLast(declaration => declaration.property === ESheetProperty.ID);
    const lineEnd = findLineEnd(source, at.open);
    const isOnLine = /^[ \t]*(?:\/\/.*)?$/.test(source.slice(at.open + 1, lineEnd));

    if ((at.name ?? "") !== plan.name) {
      heads?.push({ ...at.head, text: formatSheetGroupHead(plan.name) });
    }

    if (unnamed.has(plan)) {
      heads?.push(isDefined(own)
        ? { start: own.start, end: own.end, text: toLine(plan) }
        : isOnLine
          ? { start: lineEnd, end: lineEnd, text: `${ending}${getIndent(source, at.start)}${unit}${toLine(plan)}${at.declarations.length === 0 ? ending : ""}` }
          : { start: at.open + 1, end: at.open + 1, text: ` ${toLine(plan)}` });
    }
  }

  make(work, [...heads ?? [], ...steps ?? [], ...feet ?? []]);

  return true;
}

/**
 * @description
 * Put the rules and the groups of a text where they are to stand, a pass over the text in each step, and leave everything else as it is written:
 * comments, blank lines, named values, palettes, and the origin and the shared declarations of every group that stays.
 * A rule that is planned and not written yet is written with nothing between its braces, and one that comes into a group or leaves one
 * keeps its lines: what each says is to be brought to its TextDraw afterward.
 * See "Groups on the canvas" in docs/dsl.md.
 *
 * @param source - The text
 * @param plan - What is to stand in it, in the order of the document
 * @param known - What is known of the text and of what was done, each found out unless given
 * @param known.outline - The outline of the text. Of a group its id, its name, its declarations and where it stands are gone by, of a rule its group and where it stands,
 * and of a named value, a palette and the name of the document where they stand.
 * @param known.touched - The places among the rules of the ones the user moved, which go around the others
 * @param known.unit - What the text indents by
 * @returns The new text, once the last step is taken, or null when the text cannot be brought there in place
 */
export function* arrangeSheet(source: string, plan: ReadonlyArray<TSheetPlanned>, { outline = parseSheet(source).outline, touched = new Set(), unit = getIndentUnit(source) }: ISheetKnown = {}): Generator<void, TNullable<ISheetArranged>> {
  const work: IArranging = { source, ending: getLineEnding(source), unit, root: toRoot(outline, plan), text: source, changes: [], outline, comments: tokenizeSheet(source).tokens.filter(token => token.kind === ESheetTokenKind.COMMENT) };
  const unnamed = findUnnamed(source, plan, outline);
  const passes: ReadonlyArray<() => TNullable<boolean>> = [() => removeGone(work), () => openGone(work), () => moveBlocks(work, plan, touched)];

  for (const pass of passes) {
    // Each goes one group deeper at most, so this many are enough for whatever stands in one another.
    for (let count = 0, isDone = false; !isDone; count++) {
      const result = count > MAX_GROUP_DEPTH * 2 ? null : pass();

      if (result === null) {
        return null;
      }

      isDone = !result;

      yield;
    }
  }

  const written = new Map<TSheetPlanned, TBlock>(listBlocks(work.root.members).flatMap(block => block.plan === null ? [] : [[block.plan, block] as const]));
  const wraps = listWraps(plan, written);

  // A rule that shared its line stands on one of its own after the first time, and what is in the way of a group is found then.
  for (let count = 0, isDone = false; !isDone; count++) {
    const result = count > 2 ? null : makeRoom(work, wraps);

    if (result === null) {
      return null;
    }

    isDone = !result;
  }

  yield;

  return writeGroups(work, wraps, unnamed) ? { source: work.text, changes: work.changes, identified: [...unnamed].map(({ id }) => id) } : null;
}
