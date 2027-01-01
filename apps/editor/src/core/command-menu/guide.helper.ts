import type { TAxis } from "@satd/snap";

import type { IMenuItem, IMenuNumbers } from "../types/menu.type.ts";

import { t } from "@satd/language";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@satd/model";
import { EAxis } from "@satd/snap";
import { screenToWorld } from "@satd/viewport";

import { useDocumentStore } from "../../state/document.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { GUIDE_LEVELS, GUIDE_LIMIT } from "../consts/guide.const.ts";
import { EMenuControl } from "../enums/menu-control.enum.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { addGuide, readGuideList, selectGuide } from "../guide/change.helper.ts";
import { describeGuide } from "../guide/guide.helper.ts";
import { getViewCenter } from "../view/camera.helper.ts";
import { revealRect } from "../view/reveal.helper.ts";
import { getUnitSize } from "../view/units.helper.ts";
import { remember } from "./library.helper.ts";



/**
 * @description
 * What everything about the guides stands under in the menu
 */
const PLACE = t("commandMenu.guide.guides");

/**
 * @description
 * Make what makes a guide of one way at the place that is typed, or at one of those of the screen. The guide shows on the canvas as its place is typed.
 *
 * @param axis - The axis the guide is on
 * @param words - What else people call it
 * @param edges - What the edges of the screen it can lie on are called, from the start of the axis
 * @param size - How long the axis is on the screen, in canvas units
 * @returns The control
 */
function toNewGuide(axis: TAxis, words: string, edges: readonly [start: string, end: string], size: number): IMenuNumbers {
  return {
    id: GUIDE_LEVELS[axis],
    group: EMenuGroup.VIEW,
    title: t(axis === EAxis.X ? "commandMenu.newVerticalGuide" : "commandMenu.newHorizontalGuide"),
    place: PLACE,
    words,
    twin: GUIDE_LEVELS[axis],
    kind: EMenuControl.NUMBERS,
    parts: [{ label: axis, limits: { min: -GUIDE_LIMIT, max: GUIDE_LIMIT } }],
    example: "120",
    placeholder: t("commandMenu.uppercaseInCanvasUnits", { upperCase: axis.toUpperCase() }),
    phrase: written => t("commandMenu.putItAtWritten", { written }),
    offers: [
      { values: [size / 2], hint: t("commandMenu.middleOfTheScreen") },
      { values: [0], hint: edges[0] },
      { values: [size], hint: edges[1] },
    ],
    read: () => [],
    write: ([position = 0]) => addGuide(axis, position),
    show: ([position = 0]) => useGuideStore.getState().show({ id: null, axis, position, isLost: false, pointer: null }),
    trial: () => () => useGuideStore.getState().show(null),
  };
}

/**
 * @description
 * What makes a guide at a place that is typed: a level one and an upright one, each under the title of its command
 */
export const GUIDE_CONTROLS: ReadonlyArray<IMenuNumbers> = [
  toNewGuide(EAxis.Y, t("commandMenu.addAGuideGuideLineLevelLine"), [t("commandMenu.guide.topEdge"), t("commandMenu.guide.bottomEdge")], CANVAS_HEIGHT),
  toNewGuide(EAxis.X, t("commandMenu.addAGuideGuideLineUprightLine"), [t("commandMenu.guide.leftEdge"), t("commandMenu.guide.rightEdge")], CANVAS_WIDTH),
];

/**
 * @description
 * Go to a guide: select it, the way a click on it does, show it where it is hidden, and bring it into view
 *
 * @param id - The id of the guide
 */
function goToGuide(id: string): void {
  const guide = readGuideList().find(other => other.id === id);
  const { camera, options, screen, stage } = useViewStore.getState();

  if (guide === undefined) {
    return;
  }

  // It is as long as the canvas: only the axis it is on is to be brought into view.
  const center = screenToWorld(camera, getViewCenter(stage, options));
  const place = guide.position * getUnitSize(screen)[guide.axis];

  selectGuide(id);
  revealRect({ x: guide.axis === EAxis.X ? place : center.x, y: guide.axis === EAxis.Y ? place : center.y, width: 0, height: 0 });
}

/**
 * @description
 * List the guides of the project, each to go to, the ones of one way together and from the start of their axis. It is how a guide is chosen
 * without the pointer: the keys move it from there.
 */
export const listGuideItems: () => ReadonlyArray<IMenuItem> = remember(
  () => [useDocumentStore.getState().history.present.state],
  () => readGuideList().toSorted((first, second) => second.axis.localeCompare(first.axis) || first.position - second.position).map((guide): IMenuItem => ({
    id: `guide:${guide.id}`,
    title: describeGuide(guide),
    group: EMenuGroup.VIEW,
    place: PLACE,
    words: t("commandMenu.selectAGuideGoToGuideLine"),
    noted: "list:view",
    run: () => goToGuide(guide.id),
    said: () => t("commandMenu.selectedGuide", { guide: describeGuide(guide) }),
  })),
);
