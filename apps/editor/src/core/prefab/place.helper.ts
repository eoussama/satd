import type { TNullable } from "@eoussama/core";
import type { IVector2 } from "@satd/model";
import type { IPoint } from "@satd/viewport";

import type { ICustomEntry } from "../types/custom.type.ts";
import type { IKnownPrefab } from "../types/prefab.type.ts";
import type { IToolDrag } from "../types/tool.type.ts";

import { t } from "@satd/language";
import { getMemberDepth, toMembers } from "@satd/model";
import { createCopyContent, shiftCopies } from "@satd/prefab";
import { screenToWorld } from "@satd/viewport";
import { useCustomStore } from "../../state/custom.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { DRAW_CURSOR } from "../consts/tool.const.ts";
import { settleAndTell } from "../custom/custom.helper.ts";
import { getCustomName } from "../custom/entry.helper.ts";
import { insertTextDraws } from "../document/document.helper.ts";
import { findFreeOffset } from "../document/place.helper.ts";
import { forgetTraces } from "../document/trace.helper.ts";
import { EDragKind } from "../enums/drag-kind.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { readEntered } from "../group/entered.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { centerOn } from "../move/center.helper.ts";
import { findMove, shiftTextDraw } from "../move/move.helper.ts";
import { tidyRect } from "../move/snapping.helper.ts";
import { toLead } from "../piece/lead.helper.ts";
import { getJointBounds } from "../textdraw/joint.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { describePlace } from "../tool/readout.helper.ts";
import { createSnapping, readStep } from "../tool/subject.helper.ts";
import { joinNames } from "../utils/names.ts";
import { getCanvasCenter } from "../view/camera.helper.ts";
import { worldToCanvas } from "../view/units.helper.ts";
import { isPlaceable } from "./own.helper.ts";



/**
 * @description
 * Tell what the step is called that puts a prefab on the canvas
 *
 * @param prefab - The prefab
 * @returns The name of the step
 */
function toLabel(prefab: IKnownPrefab): string {
  return t("common.addName", { name: prefab.document.name });
}

/**
 * @description
 * Check if there is something of a prefab to put into the project that is on, and say why not where there is not
 *
 * @param prefab - The prefab
 * @returns True if it can be put there, false once it was said why it cannot
 */
export function checkPlaceable(prefab: IKnownPrefab): boolean {
  const { name, textdraws } = prefab.document;

  if (textdraws.length === 0) {
    notify(t("prefab.thereIsNothingInNameYet", { name }), { tone: EToastTone.ERROR });
  }
  else if (!isPlaceable(prefab.id)) {
    notify(t("prefab.nameCannotBePutHereAPrefab", { name }), { tone: EToastTone.ERROR });
  }

  return textdraws.length > 0 && isPlaceable(prefab.id);
}

/**
 * @description
 * Take the custom models a prefab shows into the project it was put into. The project keeps its own where it has another one under a number, and that is said.
 *
 * @param entries - The custom models of the prefab
 */
export function takeCustoms(entries: ReadonlyArray<ICustomEntry>): void {
  const { customs, put } = useCustomStore.getState();
  const known = new Map(customs.map(custom => [custom.model, custom]));
  const rivals = entries.filter(({ model, shape, textures }) => {
    const own = known.get(model);

    return own !== undefined && (own.shape.hash !== shape.hash || own.textures.hash !== textures.hash);
  });
  const missing = entries.filter(({ model }) => !known.has(model));

  missing.forEach(put);

  if (missing.length > 0) {
    void settleAndTell(model => missing.some(entry => entry.model === model));
  }

  if (rivals.length > 0) {
    notify(rivals.length === 1
      ? t("prefab.theProjectHasAnotherCustomModel", { model: String(rivals[0]!.model), name: getCustomName(known.get(rivals[0]!.model)!) })
      : t("prefab.theProjectHasOtherCustomModels", { models: joinNames(rivals.map(({ model }) => String(model))) }));
  }
}

/**
 * @description
 * Put a prefab into the document at an offset from where it stands by itself: a group in the one that was gone into, over what is in there, with names and ids that are free,
 * and with the palettes its colors follow where the document has none of them
 *
 * @param prefab - The prefab
 * @returns Puts it in, and tells the ids of its TextDraws and its groups in the document after that
 */
function createInsertion(prefab: IKnownPrefab): (offset: IVector2) => ReturnType<typeof insertTextDraws> {
  const content = createCopyContent(prefab);
  const into = readEntered(getMemberDepth(toMembers(content)));
  const { state } = useDocumentStore.getState().history.present;

  return offset => insertTextDraws(state, content.textdraws.map(textdraw => shiftTextDraw(textdraw, offset)), shiftCopies(content.groups, offset), into, content.palettes);
}

/**
 * @description
 * Put a prefab on the canvas in the middle of what the camera shows, as one step, and select it. From the menu of the canvas it goes where that was opened.
 * It never lies right on what is there: each that is put there without looking elsewhere is a little down and to the right.
 * A tool that is taken up is put down with that.
 *
 * @param prefab - The prefab
 */
export function addPrefab(prefab: IKnownPrefab): void {
  if (!checkPlaceable(prefab)) {
    return;
  }

  const { change, history } = useDocumentStore.getState();
  const { camera, options, screen, stage } = useViewStore.getState();
  const { menu, take } = useToolStore.getState();
  const { groups: held, textdraws } = prefab.document;
  const place = menu === null ? getCanvasCenter(camera, stage, screen, options) : worldToCanvas(screenToWorld(camera, menu), screen);
  const center = centerOn(textdraws, place, held);
  const free = findFreeOffset(history.present.state.textdraws.map(({ position }) => position), textdraws.map(textdraw => shiftTextDraw(textdraw, center).position), 0);
  const [next, ids, groups] = createInsertion(prefab)({ x: center.x + free.x, y: center.y + free.y });

  take(null);
  forgetTraces(ids);
  change(toLabel(prefab), () => next, null, ids, groups);
  takeCustoms(prefab.customs);
}

/**
 * @description
 * Begin to put a prefab on the canvas with the pointer. It is one gesture, which becomes one step, and the group is what is selected.
 * The corner of it goes where the pointer is and catches on what is near, as one that is moved does. With Control or Command held it catches on nothing.
 *
 * @param prefab - The prefab
 * @returns The drag, or null when the prefab cannot be put here, which is said
 */
export function createPrefabDrag(prefab: IKnownPrefab): TNullable<IToolDrag> {
  const layout = readScreenLayout();
  const { groups, textdraws } = prefab.document;
  const [first] = textdraws;
  const lead = first === undefined ? undefined : toLead(textdraws, first, groups);
  const bounds = getJointBounds(textdraws, layout, groups);

  if (!checkPlaceable(prefab) || lead === undefined || bounds === null) {
    return null;
  }

  const insert = createInsertion(prefab);
  const read = createSnapping(new Set());
  const subject = { rect: tidyRect(bounds), lead };
  const corner = worldToCanvas(subject.rect, layout.screen);

  forgetTraces(insert({ x: 0, y: 0 })[1]);
  useDocumentStore.getState().beginGesture(toLabel(prefab));

  return {
    cursor: () => DRAW_CURSOR,

    move(point, keys): void {
      const { offset, guides } = findMove(subject, { x: point.x - subject.rect.x, y: point.y - subject.rect.y }, false, keys.mod ? null : read(), useViewStore.getState().screen, readStep());
      const [next, ids, groups] = insert(offset);

      useDocumentStore.getState().updateGesture(() => next, ids, groups);
      useToolStore.getState().show({ kind: EDragKind.DRAW, marquee: null, guides, readout: describePlace({ x: corner.x + offset.x, y: corner.y + offset.y }) });
    },

    end(): void {
      useDocumentStore.getState().commitGesture();
      useToolStore.getState().show(null);
      takeCustoms(prefab.customs);
    },

    cancel(): void {
      useDocumentStore.getState().cancelGesture();
      useToolStore.getState().show(null);
    },
  };
}

/**
 * @description
 * Put a prefab with its corner where the pointer clicked, as one step, and select it, as a drag that goes nowhere would
 *
 * @param prefab - The prefab
 * @param point - Where it clicked, in world units
 * @param isFree - Whether it catches on nothing, as it does with Control or Command held
 */
export function placePrefab(prefab: IKnownPrefab, point: IPoint, isFree: boolean): void {
  const drag = createPrefabDrag(prefab);

  drag?.move(point, { alt: false, mod: isFree, shift: false });
  drag?.end();
}
