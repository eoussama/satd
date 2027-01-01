import type { TNullable } from "@eoussama/core";

import type { THalf } from "../enums/half.enum.ts";
import type { TLayersTab } from "../enums/layers-tab.enum.ts";
import type { IHalvesSettings } from "../types/settings.type.ts";

import { t } from "@satd/language";
import { useHalvesStore } from "../../state/halves.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { HALF_COLLAPSE_HEIGHT, HALF_MIN_HEIGHT, HALVES } from "../consts/panel.const.ts";
import { EHalf } from "../enums/half.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";



/**
 * @description
 * Tell which half of the side panel the other one is
 *
 * @param half - A half
 * @returns The other one
 */
export function getOtherHalf(half: THalf): THalf {
  return half === EHalf.PROPERTIES ? EHalf.LAYERS : EHalf.PROPERTIES;
}

/**
 * @description
 * Check if the side panel is too low for both of its halves to be of use
 *
 * @param height - How tall it is, in CSS pixels, or 0 while that is not known
 * @returns True if only one of them can be open, false otherwise
 */
export function isTooLow(height: number): boolean {
  return height > 0 && height < 2 * HALF_MIN_HEIGHT;
}

/**
 * @description
 * Tell how tall the properties are while both halves are open: as much of the panel as their share,
 * unless one of the two would have less than its least height
 *
 * @param share - How much of the panel they have, from 0 to 1
 * @param height - How tall the panel is, in CSS pixels
 * @returns Their height, in whole CSS pixels
 */
export function getPropertiesHeight(share: number, height: number): number {
  return Math.max(HALF_MIN_HEIGHT, Math.min(Math.floor(height) - HALF_MIN_HEIGHT, Math.round(share * height)));
}

/**
 * @description
 * Tell how the halves share the panel once the line between them is dragged somewhere. A half that has no room left there is collapsed,
 * and one that has too little keeps its least height.
 *
 * @param top - How far the line is from the top of the panel, in CSS pixels
 * @param height - How tall the panel is, in CSS pixels
 * @returns How they share it
 */
export function shareAt(top: number, height: number): IHalvesSettings {
  const collapsed = top < HALF_COLLAPSE_HEIGHT ? EHalf.PROPERTIES : height - top < HALF_COLLAPSE_HEIGHT ? EHalf.LAYERS : null;

  return { share: getPropertiesHeight(top / height, height) / height, collapsed };
}

/**
 * @description
 * Tell which half of the side panel is collapsed to its header: the one the user left so, or the one that gives way in a window with no room for both
 *
 * @returns The half, or null while both are open
 */
export function readCollapsedHalf(): TNullable<THalf> {
  const { height, yielding } = useHalvesStore.getState();

  return useSettingsStore.getState().settings.halves.collapsed ?? (isTooLow(height) ? yielding : null);
}

/**
 * @description
 * Tell how much of the height of the side panel the properties have as it shows
 *
 * @returns How many percent of it, which is 0 while they are collapsed and 100 while the layers are
 */
export function readShare(): number {
  const { height } = useHalvesStore.getState();
  const { share } = useSettingsStore.getState().settings.halves;
  const collapsed = readCollapsedHalf();

  if (collapsed !== null) {
    return collapsed === EHalf.PROPERTIES ? 0 : 100;
  }

  return Math.round(100 * (height > 0 ? getPropertiesHeight(share, height) / height : share));
}

/**
 * @description
 * Say how the halves share the side panel as it shows
 *
 * @returns The words, such as "Properties 60%, layers 40%"
 */
export function describeShare(): string {
  const collapsed = readCollapsedHalf();
  const share = readShare();

  return collapsed === null ? t("panel.propertiesShareLayersRest", { share, rest: 100 - share }) : t("panel.titleCollapsed", { title: HALVES[collapsed].title });
}

/**
 * @description
 * Check if a half of the side panel shows: the panel is open, and the half is not collapsed in it
 *
 * @param half - The half
 * @returns True if it shows, false otherwise
 */
export function isHalfShown(half: THalf): boolean {
  return !useSettingsStore.getState().settings.panels[EPanel.SIDE].collapsed && readCollapsedHalf() !== half;
}

/**
 * @description
 * Show a half of the side panel, for whatever goes to something in it: the panel is opened, and so is the half.
 * Where there is no room for both, the other one gives way to it.
 *
 * @param half - The half
 */
export function showHalf(half: THalf): void {
  const { setHalves, settings, togglePanel } = useSettingsStore.getState();

  useHalvesStore.getState().give(getOtherHalf(half));

  if (settings.halves.collapsed === half) {
    setHalves({ collapsed: null });
  }

  if (settings.panels[EPanel.SIDE].collapsed) {
    togglePanel(EPanel.SIDE);
  }
}

/**
 * @description
 * Collapse a half of the side panel that shows, which leaves all of the panel to the other one, and show it when it does not
 *
 * @param half - The half
 */
export function toggleHalf(half: THalf): void {
  if (isHalfShown(half)) {
    useSettingsStore.getState().setHalves({ collapsed: half });
  }
  else {
    showHalf(half);
  }
}

/**
 * @description
 * Show a tab of the layers, the list or what is wrong, which are opened when they are collapsed
 *
 * @param tab - Which tab
 */
export function showLayersTab(tab: TLayersTab): void {
  showHalf(EHalf.LAYERS);
  useLayersStore.getState().showTab(tab);
}

/**
 * @description
 * Listen for what decides which half of the side panel is collapsed: how the user left them, how tall the panel is and which of them gives way
 *
 * @param listener - Called when any of it changes
 * @returns Stops the listening
 */
export function subscribeToHalves(listener: () => void): () => void {
  const unsubscribes = [
    useSettingsStore.subscribe(({ settings }, { settings: before }) => settings.halves !== before.halves && listener()),
    useHalvesStore.subscribe(listener),
  ];

  return () => unsubscribes.forEach(unsubscribe => unsubscribe());
}
