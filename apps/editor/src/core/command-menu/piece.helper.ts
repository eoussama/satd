import type { TNullable } from "@eoussama/core";
import type { IPieceChoiceSetting, IPieceNumberSetting, TPieceValue } from "@satd/model";
import type { TPieceGroup } from "@satd/prefab";

import type { IMenuChoice, IMenuColor, IMenuNumbers, IMenuText, TMenuControl } from "../types/menu.type.ts";
import type { IPieceField } from "../types/piece-field.type.ts";

import { t } from "@satd/language";
import { EPieceSetting, EPieceValue, listGroupTextDraws } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { EMenuControl } from "../enums/menu-control.enum.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { followPieces, getSharedLink, showFollowed } from "../piece/color.helper.ts";
import { readPieces } from "../piece/read.helper.ts";
import { changePieces, getChoiceTitle, getPieceLimits, getSharedValue, listPieceFields, updatePieces } from "../piece/value.helper.ts";
import { isMixed } from "../properties/mixed.helper.ts";
import { clampNumber } from "../properties/number.helper.ts";
import { toDocumentTrial } from "./trial.helper.ts";



/**
 * @description
 * Read what is ready-made and selected as it is set, whatever only shows on the canvas
 *
 * @returns The groups
 */
function readSet(): ReadonlyArray<TPieceGroup> {
  const { history, selectedGroups, selection } = useDocumentStore.getState();

  return readPieces({ history: history.gesture?.origin ?? history, selectedGroups, selection });
}

/**
 * @description
 * Tell why nothing can be set on what is ready-made: all of it is locked
 *
 * @returns The reason, or null when it can
 */
function explainLocked(): TNullable<string> {
  const { history, locked, selectedGroups } = useDocumentStore.getState();

  return locked.size > 0 && listGroupTextDraws(history.present.state, selectedGroups).every(id => locked.has(id)) ? t("commandMenu.itIsLocked") : null;
}

/**
 * @description
 * Make the control of a setting of what is ready-made
 *
 * @param field - The setting
 * @returns The control
 */
function toControl(field: IPieceField): TMenuControl {
  const { action, setting, title, words } = field;
  const trial = toDocumentTrial(action);
  const base = { id: `property:piece-${setting.key}`, group: EMenuGroup.PROPERTIES, place: t("commandMenu.piece.properties"), title, words, problem: explainLocked, trial };

  /**
   * @description
   * Read what they are all set to
   *
   * @returns The value, or null where they differ
   */
  const read = (): TNullable<TPieceValue> => {
    const value = getSharedValue(readSet(), setting.key);

    return isMixed(value) ? null : value;
  };

  switch (setting.kind) {
    case EPieceValue.COLOR:
      return {
        ...base,
        kind: EMenuControl.COLOR,
        read: () => read() as TNullable<number>,
        write: color => changePieces(field, () => color),
        show: color => updatePieces(field, () => color),
        following: {
          read: () => getSharedLink(readSet(), setting.key),
          write: named => followPieces(field, named),
          show: named => showFollowed(field, named),
        },
      } satisfies IMenuColor;

    case EPieceValue.TEXT:
      return { ...base, kind: EMenuControl.TEXT, read: () => read() as TNullable<string>, write: text => changePieces(field, () => text), show: text => updatePieces(field, () => text) } satisfies IMenuText;

    case EPieceValue.NUMBER:
      return toNumberControl(base, field as IPieceField<IPieceNumberSetting>, () => read() as TNullable<number>);

    case EPieceValue.CHOICE:
      return toChoiceControl(base, field as IPieceField<IPieceChoiceSetting>, read);
  }
}

/**
 * @description
 * Make the control of a number
 *
 * @param base - What every control has
 * @param field - The setting
 * @param read - Reads the number they share
 * @returns The control
 */
function toNumberControl(base: Pick<TMenuControl, "group" | "id" | "place" | "problem" | "title" | "trial" | "words">, field: IPieceField<IPieceNumberSetting>, read: () => TNullable<number>): IMenuNumbers {
  const limits = getPieceLimits(field.setting);

  /**
   * @description
   * Read the number that is typed, within the limits
   *
   * @param values - What is typed
   * @returns The change to it
   */
  const toValue = (values: ReadonlyArray<number>) => (value: TPieceValue): TPieceValue => values[0] === undefined ? value : clampNumber(values[0], limits);

  return {
    ...base,
    kind: EMenuControl.NUMBERS,
    example: String(field.setting.initial),
    parts: [{ label: t("commandMenu.piece.theNumber"), limits }],
    read: () => [read()],
    write: values => changePieces(field, toValue(values)),
    show: values => updatePieces(field, toValue(values)),
  };
}

/**
 * @description
 * Make the control of one of a few values
 *
 * @param base - What every control has
 * @param field - The setting
 * @param read - Reads the value they share
 * @returns The control. What stands in the middle of a ring is called what it is, since its own text has the name of the row.
 */
function toChoiceControl(base: Pick<TMenuControl, "group" | "id" | "place" | "problem" | "title" | "trial" | "words">, field: IPieceField<IPieceChoiceSetting>, read: () => TNullable<TPieceValue>): IMenuChoice {
  return {
    ...base,
    title: field.setting.key === EPieceSetting.TEXT_KIND ? t("commandMenu.textInTheMiddle") : field.title,
    kind: EMenuControl.CHOICE,
    options: () => field.setting.choices.map(choice => ({
      id: String(choice),
      label: getChoiceTitle(choice),
      set: () => changePieces(field, () => choice),
      show: () => updatePieces(field, () => choice),
    })),
    read: () => {
      const value = read();

      return value === null ? null : String(value);
    },
  };
}

/**
 * @description
 * Make the controls of everything that is set on what is ready-made and selected as one
 *
 * @returns The controls, in the order the properties have them. There are none while anything else is selected.
 */
export function toPieceControls(): ReadonlyArray<TMenuControl> {
  return listPieceFields(readSet()).map(toControl);
}
