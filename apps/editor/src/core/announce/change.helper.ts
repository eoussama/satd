import type { TNullable } from "@eoussama/core";
import type { IDocument, IGroup, ITextDraw } from "@satd/model";
import type { IGuide } from "@satd/snap";

import type { IMoment, ISaidElsewhere } from "../types/announce.type.ts";
import type { IScreenLayout } from "../types/layout.type.ts";

import { redoLabel, undoLabel } from "@satd/history";
import { listGroupTextDraws } from "@satd/model";
import { KINDS } from "../consts/kind.const.ts";
import { REPEAT_TITLE } from "../consts/repeat.const.ts";
import { SCOPE_TITLES } from "../consts/scope.const.ts";
import { STAGE_TOOL_ENDS } from "../consts/tool.const.ts";
import { getSelectedTextDraws } from "../document/selection.helper.ts";
import { EStageTool } from "../enums/stage-tool.enum.ts";
import { getGroupTitle } from "../group/name.helper.ts";
import { getSelectedGroup, getSelectedUnits } from "../group/unit.helper.ts";
import { describeGuide, findGuide, getGuideWay } from "../guide/guide.helper.ts";
import { getGuides } from "../guide/keep.helper.ts";
import { formatIssueCount, formatSeverity } from "../issues/issue.helper.ts";
import { getGroupPreview } from "../layers/preview.helper.ts";
import { sayGroup } from "../prefab/say.helper.ts";
import { formatNumber } from "../properties/number.helper.ts";
import { getTextDrawKind } from "../textdraw/kind.helper.ts";
import { describeDrawTool } from "../tool/draw-hint.helper.ts";
import { isDrawTool } from "../tool/kind.helper.ts";
import { describeStageTool } from "../tool/stage-hint.helper.ts";
import { describeSize } from "../view/size.helper.ts";



/*
 * What a screen reader is told of a change on the canvas, which is a picture to it: in a few words, what changed and to what.
 * Everything here compares two moments, so a key that is held and moves something fifty times is told of once, by where that ended up.
 */

/**
 * @description
 * Count TextDraws in words, by the name of the one where there is one, or of the group they are selected as
 *
 * @param textdraws - The TextDraws
 * @param group - The group that is selected as one and holds them, none unless given
 * @returns The name, or how many there are
 */
function toSubject(textdraws: ReadonlyArray<ITextDraw>, group: TNullable<IGroup> = null): string {
  if (group !== null) {
    return getGroupTitle(group);
  }

  return textdraws.length === 1 ? textdraws[0]!.name : `${textdraws.length} TextDraws`;
}

/**
 * @description
 * Tell which step was taken back or done again, if the document went along its timeline and was not changed
 *
 * @param before - The moment before
 * @param after - The moment after
 * @returns What happened to the step, or null when the change is a step of its own
 */
function describeTravel(before: IMoment, after: IMoment): TNullable<string> {
  const { state } = after.history.present;
  const isIn = (entries: IMoment["history"]["past"]): boolean => entries.some(entry => entry.state === state);

  if (isIn(before.history.past)) {
    return `Undid ${redoLabel(after.history)?.toLowerCase() ?? "a step"}`;
  }

  return isIn(before.history.future) ? `Redid ${undoLabel(after.history)?.toLowerCase() ?? "a step"}` : null;
}

/**
 * @description
 * Tell which TextDraws came, went or have another name. The id of a TextDraw goes by its name, so one that is renamed
 * is another one at the same place of a document that is as long.
 *
 * @param before - The TextDraws before
 * @param after - The TextDraws after
 * @returns What happened to them, or null when the same ones are there
 */
function describeMembers(before: ReadonlyArray<ITextDraw>, after: ReadonlyArray<ITextDraw>): TNullable<string> {
  const known = new Set(before.map(textdraw => textdraw.id));
  const left = new Set(after.map(textdraw => textdraw.id));
  const added = after.filter(textdraw => !known.has(textdraw.id));
  const removed = before.filter(textdraw => !left.has(textdraw.id));
  const [renamed] = removed;

  if (added.length === 1 && renamed !== undefined && removed.length === 1 && before.indexOf(renamed) === after.indexOf(added[0]!)) {
    return `${renamed.name} renamed to ${added[0]!.name}`;
  }

  const parts = [
    added.length > 0 ? `${toSubject(added)} added${added.length === 1 ? `, ${KINDS[getTextDrawKind(added[0]!)].title.toLowerCase()}` : ""}` : "",
    removed.length > 0 ? `${toSubject(removed)} deleted, ${after.length} left` : "",
  ].filter(part => part !== "");

  return parts.length === 0 ? null : parts.join(". ");
}

/**
 * @description
 * Tell which groups were made, taken apart or have another name. The id of a group goes by its name, so one that is renamed
 * is another one at the same place of a list that is as long.
 *
 * @param before - The document before
 * @param after - The document after
 * @returns What happened to them, or null when the same ones are there
 */
function describeGroups(before: IDocument, after: IDocument): TNullable<string> {
  if (before.groups === after.groups) {
    return null;
  }

  const [known, left] = [before, after].map(({ groups }) => new Set(groups.map(({ id }) => id))) as [Set<string>, Set<string>];
  const added = after.groups.filter(({ id }) => !known.has(id));
  const removed = before.groups.filter(({ id }) => !left.has(id));
  const renamed = before.groups.length === after.groups.length ? after.groups.flatMap((group, index) => before.groups[index]!.name === group.name ? [] : [[before.groups[index]!, group] as const]) : [];
  const [names] = renamed;

  if (renamed.length === 1 && names !== undefined && added.length === removed.length) {
    return `${getGroupTitle(names[0])} renamed to ${getGroupTitle(names[1])}`;
  }

  const parts = [
    ...added.map(group => `${getGroupTitle(group)} made of ${getGroupPreview(listGroupTextDraws(after, [group.id]).length)}`),
    ...removed.map(group => `${getGroupTitle(group)} taken apart`),
  ];

  return parts.length === 0 ? null : parts.join(". ");
}

/**
 * @description
 * Tell what changed of the TextDraws that are selected: where they are, how large they are, how the model of a preview is turned and how near it is,
 * their place in the order they are drawn in, or their scope.
 *
 * @param before - The moment before
 * @param after - The moment after
 * @param layout - The layout of the document after
 * @param otherwise - What to say of a change that has no words of its own, or null to say nothing of it
 * @returns What changed, or null when nothing of them did
 */
function describeEdits(before: IMoment, after: IMoment, layout: IScreenLayout, otherwise: TNullable<string>): TNullable<string> {
  const known = new Map(before.history.present.state.textdraws.map(textdraw => [textdraw.id, textdraw]));
  const { textdraws } = after.history.present.state;
  const selected = getSelectedTextDraws(after);
  const changed = selected.filter(textdraw => known.get(textdraw.id) !== textdraw);
  const [first] = selected;
  const [edited] = changed;
  const group = getSelectedGroup(after);
  const old = edited === undefined ? undefined : known.get(edited.id);

  if (edited === undefined || old === undefined) {
    const toPlace = (list: ReadonlyArray<ITextDraw>): number => list.filter(textdraw => textdraw.scope === first?.scope).findIndex(textdraw => textdraw.id === first?.id);
    const place = toPlace(textdraws);
    const count = textdraws.filter(textdraw => textdraw.scope === first?.scope).length;

    return first === undefined || place === toPlace(before.history.present.state.textdraws)
      ? null
      : selected.length > 1 ? "Order changed" : `Now ${count - place} of ${count} from the front`;
  }

  const isMoved = edited.position.x !== old.position.x || edited.position.y !== old.position.y;
  const { rotation, zoom } = edited.preview;
  const isTurned = rotation.x !== old.preview.rotation.x || rotation.y !== old.preview.rotation.y || rotation.z !== old.preview.rotation.z;
  const isResized = [[edited.textSize, old.textSize], [edited.letterSize, old.letterSize]].some(([next, last]) => next!.x !== last!.x || next!.y !== last!.y);
  const parts: Array<string> = [];

  if (edited.scope !== old.scope) {
    parts.push(`Now ${SCOPE_TITLES[edited.scope].toLowerCase()}`);
  }

  // The size of a text can be given by where it ends, which goes along with it as it is moved.
  const size = isResized ? describeSize([edited], layout)?.units : undefined;
  const wasSize = isResized ? describeSize([old], layout)?.units : undefined;

  if (size !== undefined && size !== wasSize) {
    parts.push(`${changed.length > 1 ? `${toSubject(changed, group)} resized` : `Resized to ${size}`}`);
  }

  if (isMoved) {
    parts.push(changed.length > 1 ? `${toSubject(changed, group)} moved` : `Moved to ${formatNumber(edited.position.x)}, ${formatNumber(edited.position.y)}`);
  }

  if (isTurned) {
    parts.push(changed.length > 1 ? `${toSubject(changed, group)} turned` : `Turned to ${formatNumber(rotation.x)}, ${formatNumber(rotation.y)}, ${formatNumber(rotation.z)}`);
  }

  if (zoom !== old.preview.zoom && changed.length === 1) {
    parts.push(`At a zoom of ${formatNumber(zoom)}`);
  }

  return parts.length > 0 ? parts.join(". ") : otherwise;
}

/**
 * @description
 * Tell of the last step of the document as done, by its name, which is written as what to do
 *
 * @param after - The moment after it
 * @returns That it is done, or null when there is no step
 */
function describeStep(after: IMoment): TNullable<string> {
  const step = undoLabel(after.history);

  return step === null ? null : `Done: ${step.toLowerCase()}`;
}

/**
 * @description
 * Tell which TextDraws were hidden or shown, locked or unlocked
 *
 * @param before - The ids that were marked before
 * @param after - The ids that are marked after
 * @param textdraws - The TextDraws of the document
 * @param words - What it is called to be marked, and to be no longer
 * @returns What happened, or null when nothing did
 */
function describeMarks(before: ReadonlySet<string>, after: ReadonlySet<string>, textdraws: ReadonlyArray<ITextDraw>, words: readonly [on: string, off: string]): TNullable<string> {
  if (before === after) {
    return null;
  }

  const changed = [true, false].map(on => textdraws.filter(({ id }) => after.has(id) === on && before.has(id) !== on));

  return changed.flatMap((list, index) => list.length === 0 ? [] : [`${toSubject(list)} ${words[index]}`]).join(". ") || null;
}

/**
 * @description
 * Tell which tool was taken up, by what is done with it, or that it was put down
 *
 * @param before - The moment before
 * @param after - The moment after
 * @returns What happened to it, or null when nothing did
 */
function describeTool(before: IMoment, after: IMoment): TNullable<string> {
  const { tool } = after;

  if (tool === before.tool) {
    return null;
  }

  if (tool === null) {
    return before.tool === null || isDrawTool(before.tool) ? "Drawing is off" : STAGE_TOOL_ENDS[before.tool];
  }

  if (!isDrawTool(tool)) {
    const { click, more } = describeStageTool(tool);

    return `${click}. ${more}`;
  }

  const { drag, click, key } = describeDrawTool(tool);

  return [drag, click, key].filter(part => part !== null).join(". ");
}

/**
 * @description
 * Tell which guides came, went or moved, or which one is selected now
 *
 * @param before - The moment before
 * @param after - The moment after
 * @returns What happened to them, or null when nothing did
 */
function describeGuides(before: IMoment, after: IMoment): TNullable<string> {
  const [old, now] = [before, after].map(moment => getGuides(moment.history.present.state)) as [ReadonlyArray<IGuide>, ReadonlyArray<IGuide>];
  const added = now.filter(guide => findGuide(old, guide.id) === null);
  const removed = old.filter(guide => findGuide(now, guide.id) === null);
  const moved = now.filter(guide => (findGuide(old, guide.id)?.position ?? guide.position) !== guide.position);
  const selected = after.guide === before.guide ? null : findGuide(now, after.guide);
  const toGuides = (guides: ReadonlyArray<IGuide>): string => guides.length === 1 ? describeGuide(guides[0]!) : `${guides.length} guides`;

  const parts = [
    added.length > 0 ? `${toGuides(added)} added` : "",
    removed.length > 0 ? `${toGuides(removed)} deleted, ${now.length} left` : "",
    ...moved.map(guide => `${getGuideWay(guide.axis)} guide moved to ${formatNumber(guide.position)}`),
  ].filter(part => part !== "");

  if (parts.length > 0) {
    return parts.join(". ");
  }

  return selected === null ? null : `${describeGuide(selected)} selected`;
}

/**
 * @description
 * Tell what is wrong with the document now that was not before, or that nothing is anymore
 *
 * @param before - The moment before
 * @param after - The moment after
 * @returns What is wrong, or null when nothing new is
 */
function describeIssues(before: IMoment, after: IMoment): TNullable<string> {
  if (after.issues.length === 0) {
    return before.issues.length === 0 ? null : formatIssueCount(0);
  }

  const known = new Set(before.issues.map(issue => `${issue.textdrawId} ${issue.code}`));
  const found = after.issues.filter(issue => !known.has(`${issue.textdrawId} ${issue.code}`));
  const [first] = found;

  if (first === undefined) {
    return null;
  }

  return found.length === 1 ? `${formatSeverity(first.severity)}: ${first.message}` : `${found.length} new issues`;
}

/**
 * @description
 * Tell what is selected: the one TextDraw with its kind, the one group with how much is in it, or how many things there are
 *
 * @param after - The moment
 * @param selected - The TextDraws that are selected, at least one
 * @returns What is
 */
function describePicked(after: IMoment, selected: ReadonlyArray<ITextDraw>): string {
  const group = getSelectedGroup(after);
  const units = getSelectedUnits(after);

  if (group !== null) {
    return `${getGroupTitle(group)} selected, ${sayGroup(group, selected.length)}`;
  }

  if (selected.length === 1) {
    return `${selected[0]!.name} selected, ${KINDS[getTextDrawKind(selected[0]!)].title.toLowerCase()}`;
  }

  return units.length === selected.length ? `${toSubject(selected)} selected` : `${units.length} selected, ${toSubject(selected)} in all`;
}

/**
 * @description
 * Say what changed from one moment to another, in a few words: what was selected, what became of it, and what is wrong with it,
 * and what the pointer does now.
 * What has the focus and says a part of it by itself is not repeated, unless it was done from the command menu, which had the focus then.
 * What was done there is told by what came of it, and in the words of the menu where that has none of its own, or where nothing here changed.
 *
 * @param before - The moment before
 * @param after - The moment after
 * @param layout - The layout of the document after
 * @param elsewhere - What the thing that has the focus says by itself
 * @param done - What was done from the command menu, in its words, or null when nothing was
 * @returns What to tell, which is empty when there is nothing to
 */
export function describeChange(before: IMoment, after: IMoment, layout: IScreenLayout, elsewhere: ISaidElsewhere, done: TNullable<string>): string {
  const { name, textdraws } = after.history.present.state;
  const isChanged = after.history.present.state !== before.history.present.state;
  const travel = isChanged ? describeTravel(before, after) : null;

  const [place, tabs] = after.tab;
  const count = textdraws.length === 1 ? "1 TextDraw" : `${textdraws.length} TextDraws`;

  // Another project has nothing to do with the one before, whatever the two have in them.
  if (after.project !== before.project && tabs > 1) {
    return `${name}, ${count}, tab ${place} of ${tabs}`;
  }

  const was = before.history.present.state;

  // An empty one that is started again with what was chosen for it, as in the setup, is the same one. What was chosen says so itself.
  if (after.project === before.project && elsewhere.edits && textdraws.length + was.textdraws.length === 0 && name === was.name) {
    return "";
  }

  // One that was opened in the place of another has a timeline of its own, which starts with it.
  if (after.project !== before.project || (isChanged && travel === null && after.history.past.length === 0)) {
    return `${name} opened, ${count}`;
  }

  // What the grid has was seen before it was kept, and says more than how many TextDraws came with it.
  if (isChanged && travel === null && done !== null && undoLabel(after.history) === REPEAT_TITLE) {
    return [done, describeIssues(before, after)].filter(part => part !== null).join(". ");
  }

  const guides = describeGuides(before, after);
  const isTold = isChanged && (travel !== null || done !== null || !elsewhere.edits);
  // What is drawn has its text or color opened at once, which has the focus then and says nothing of what was drawn.
  const isDrawn = isChanged && isDrawTool(before.tool) && after.tool === null;
  const isTaken = isChanged && before.tool === EStageTool.COLOR && after.tool === null;
  const members = isTold || isDrawn ? describeMembers(before.history.present.state.textdraws, textdraws) : null;
  const groups = isTold && members === null ? describeGroups(before.history.present.state, after.history.present.state) : null;
  const selected = getSelectedTextDraws(after);
  // A guide that is selected or let go of is told of in the place of the TextDraws, of which none is selected then.
  const isLetGo = before.guide !== null && after.guide === null && after.selection.length === 0 && guides === null;
  const isPicked = (isLetGo || ((after.selection !== before.selection || after.selectedGroups !== before.selectedGroups) && after.guide === null)) && members === null && groups === null && (done !== null || (!elsewhere.selection && !elsewhere.edits));
  const picked = selected.length === 0 ? "Nothing selected" : describePicked(after, selected);

  const changes = [
    travel,
    members,
    groups,
    elsewhere.edits && travel === null && done === null ? null : guides,
    // What was drawn says by itself that the tool did what it was taken up for, and so does a color that was taken.
    members === null && !isTaken ? describeTool(before, after) : null,
    isPicked ? picked : null,
    isTold && members === null && groups === null && guides === null ? describeEdits(before, after, layout, travel === null ? done ?? describeStep(after) : null) : null,
    describeMarks(before.hidden, after.hidden, textdraws, ["hidden", "shown"]),
    describeMarks(before.locked, after.locked, textdraws, ["locked", "unlocked"]),
  ].filter(part => part !== null);

  return [...changes.length === 0 ? [done] : changes, describeIssues(before, after)].filter(part => part !== null).join(". ");
}
