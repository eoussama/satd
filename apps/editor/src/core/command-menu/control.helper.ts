import type { TNullable } from "@eoussama/core";
import type { INamedColor, IPalette } from "@satd/model";

import type { IMenuChoice, IMenuColor, IMenuFollowing, IMenuItem, IMenuListing, IMenuNumbers, IMenuOffer, IMenuOption, IMenuPage, IMenuSection, IMenuSwitch, IMenuText, TMenuControl } from "../types/menu.type.ts";

import { isDefined } from "@eoussama/core";
import { COLOR_NAMES } from "@satd/dsl";
import { inOrder, listWords, t } from "@satd/language";
import { findPaletteColor, formatHexColor, getNamedColor, toNamedColor } from "@satd/model";

import { useDocumentStore } from "../../state/document.state.ts";
import { isBareColor } from "../color/color.helper.ts";
import { EMenuControl } from "../enums/menu-control.enum.ts";
import { EMenuMark } from "../enums/menu-mark.enum.ts";
import { readNamed, readPlainNames, writeAlone, writeNamed } from "../palette/name.helper.ts";
import { listOwnColors } from "../piece/laid.helper.ts";
import { clampNumber, formatNumber } from "../properties/number.helper.ts";
import { toSearch } from "./match.helper.ts";
import { filterSections, groupBy, scoreItems, sortItems } from "./search.helper.ts";
import { readPalettes } from "./trial.helper.ts";
import { readMenuColor, readNumbers, readSwitch } from "./value.helper.ts";



/**
 * @description
 * What is said in the place of a value that differs among the TextDraws it is set for
 */
const MIXED = t("commandMenu.control.mixed");

/**
 * @description
 * What tells the row of a value that is typed from those of the values that are listed
 */
const TYPED = "typed";

/**
 * @description
 * How many values of a choice are found by their name where the choice itself was typed before them
 */
const OPTIONS_TYPED = 4;

/**
 * @description
 * How many of the colors of the document are listed over the ones that have a name
 */
const COLORS_SHOWN = 12;

/**
 * @description
 * How many values a choice can have for each of them to be found beside everything else. More than these are colors by their numbers.
 */
const OPTIONS_LISTED = 20;

/**
 * @description
 * How many letters of a text are shown at the end of a row
 */
const TEXT_SHOWN = 60;

/**
 * @description
 * The row of each value of a choice, as its own level lists it. A choice of thousands is gone through with every letter that is typed,
 * and its rows are made once.
 */
const rows = new WeakMap<IMenuOption, IMenuItem>();

/**
 * @description
 * Find a value of a choice
 *
 * @param control - What is set
 * @param id - What tells the value from the others
 * @returns The value, or null when the choice does not list it
 */
function findOption(control: IMenuChoice, id: TNullable<string>): TNullable<IMenuOption> {
  return id === null ? null : control.options().find(option => option.id === id) ?? null;
}

/**
 * @description
 * Write the numbers of something the way people read them
 *
 * @param control - What is set
 * @param values - Its numbers
 * @returns The numbers, in words
 */
function formatNumbers(control: IMenuNumbers, values: ReadonlyArray<number>): string {
  return control.format?.(values) ?? inOrder(values.map(formatNumber).join(", "));
}

/**
 * @description
 * Tell what something is set to now, in words
 *
 * @param control - What is set
 * @returns Its value, or that it differs among what it is set for
 */
export function describeControl(control: TMenuControl): string {
  switch (control.kind) {
    case EMenuControl.SWITCH: {
      const isOn = control.read();

      return isOn === null ? MIXED : isOn ? t("commandMenu.control.on") : t("commandMenu.control.off");
    }

    case EMenuControl.CHOICE:
      return control.describe?.() ?? findOption(control, control.read())?.label ?? MIXED;

    case EMenuControl.NUMBERS: {
      const values = control.read();
      const known = values.filter(value => value !== null);

      return known.length === values.length ? formatNumbers(control, known) : inOrder(values.map(value => value === null ? MIXED : formatNumber(value)).join(", "));
    }

    case EMenuControl.COLOR: {
      const [color, named] = [control.read(), control.following?.read() ?? null];
      const own = readPalettes().filter(({ isUsed }) => isUsed).map(({ palette }) => palette);

      return color === null ? MIXED : (named === null ? null : writeNamed(own, named, readPlainNames())) ?? formatHexColor(color);
    }

    case EMenuControl.TEXT: {
      const text = control.read();

      return text === null ? MIXED : text.length > TEXT_SHOWN ? `${text.slice(0, TEXT_SHOWN)}…` : text;
    }
  }
}

/**
 * @description
 * Make the row that sets something to a value
 *
 * @param control - What is set
 * @param key - What tells the value from the others
 * @param title - What the row says
 * @param value - The value, in words
 * @param row - What the row does, and whatever else it has
 * @returns The item
 */
function toValueItem(control: TMenuControl, key: string, title: string, value: string, row: Pick<IMenuItem, "mark" | "problem" | "run" | "show" | "value" | "words">): IMenuItem {
  return {
    id: `${control.id}=${key}`,
    group: control.group,
    title,
    noted: control.id,
    isTyped: key === TYPED,
    returns: true,
    said: () => `${control.title}: ${value}`,
    ...row,
  };
}

/**
 * @description
 * Make the row of one of the values something can be set to, as the level of it lists it
 *
 * @param control - What is set
 * @param option - The value
 * @returns The item, which is the same one each time
 */
function toOptionItem(control: IMenuChoice, option: IMenuOption): IMenuItem {
  const known = rows.get(option);

  if (known !== undefined) {
    return known;
  }

  const { id, label, hint, words, mark, set, show } = option;
  const item = toValueItem(control, id, label, label, { value: hint, words, mark, run: set, show });

  rows.set(option, item);

  return item;
}

/**
 * @description
 * Make the row of one of the values something can be set to for a heading that names what is set
 *
 * @param control - What is set
 * @param id - What tells the value from the others
 * @returns The item, as its own level lists it, or null when the choice does not list the value
 */
export function toPickedItem(control: IMenuChoice, id: string): TNullable<IMenuItem> {
  const option = findOption(control, id);

  return option === null ? null : toOptionItem(control, option);
}

/**
 * @description
 * Make the row of one of the values something can be set to for outside its level, where it names what is set too
 *
 * @param control - What is set
 * @param option - The value
 * @returns The item
 */
function toWholeOptionItem(control: IMenuChoice, option: IMenuOption): IMenuItem {
  return { ...toOptionItem(control, option), title: `${control.title}: ${option.label}`, problem: control.problem?.() ?? null };
}

/**
 * @description
 * Make the row that sets numbers that were typed, each brought within its limits
 *
 * @param control - What is set
 * @param text - What was typed
 * @param isWhole - Whether the row names what is set too
 * @returns The item, or null when just as many numbers were not typed
 */
function toNumbersItem(control: IMenuNumbers, text: string, isWhole: boolean): TNullable<IMenuItem> {
  const typed = text.trim().endsWith("%") && control.isPercent !== true ? null : readNumbers(text, control.parts.length);

  if (typed === null) {
    return null;
  }

  const values = typed.map((value, index) => clampNumber(value, control.parts[index]?.limits ?? {}));
  const written = formatNumbers(control, values);

  return toValueItem(control, TYPED, isWhole ? `${control.title}: ${written}` : control.phrase?.(written) ?? t("commandMenu.setItToWritten", { written }), written, {
    problem: control.problem?.() ?? null,
    run: () => control.write(values),
    show: () => (control.show ?? control.write)(values),
  });
}

/**
 * @description
 * Make the row that sets numbers that are offered, as the level of them lists it
 *
 * @param control - What is set
 * @param offer - The numbers
 * @returns The item
 */
function toOfferItem(control: IMenuNumbers, offer: IMenuOffer): IMenuItem {
  const { values, hint } = offer;
  const written = formatNumbers(control, values);

  return toValueItem(control, values.join(" "), written, written, {
    value: hint,
    problem: control.problem?.() ?? null,
    run: () => control.write(values),
    show: () => (control.show ?? control.write)(values),
  });
}

/**
 * @description
 * Make the row that sets numbers that are offered for outside their level, where it names what is set too
 *
 * @param control - What is set
 * @param offer - The numbers
 * @returns The item
 */
function toWholeOfferItem(control: IMenuNumbers, offer: IMenuOffer): IMenuItem {
  const item = toOfferItem(control, offer);

  return { ...item, title: `${control.title}: ${item.title}`, value: offer.names?.[0] };
}

/**
 * @description
 * Find the numbers that are offered by what people call them, such as 1080p for a screen, or by what is said of them, such as 16:9.
 * Digits alone are the start of a number that is typed, and no name.
 *
 * @param control - What is set
 * @param text - What is typed
 * @returns The ones whose name begins so, whatever its letter case and with or without a space in it
 */
function findOffers(control: IMenuNumbers, text: string): ReadonlyArray<IMenuOffer> {
  const toName = (name: string): string => name.toLowerCase().replace(/\s+/g, "");
  const typed = toName(text);

  return /^\d*$/.test(typed) ? [] : (control.offers ?? []).filter(({ names = [], hint = "" }) => [...names, hint].some(name => toName(name).startsWith(typed)));
}

/**
 * @description
 * Make the row that sets a color
 *
 * @param control - What is set
 * @param key - What tells the color from the others that are listed
 * @param title - What the row says
 * @param color - The color
 * @param words - What else the color is called
 * @returns The item
 */
function toColorItem(control: IMenuColor, key: string, title: string, color: number, words?: string): IMenuItem {
  const written = formatHexColor(color);

  return toValueItem(control, key, title, written, {
    value: title.includes(written) ? undefined : written,
    words,
    mark: { kind: EMenuMark.COLOR, color },
    problem: control.problem?.() ?? null,
    run: () => control.write(color),
    show: () => (control.show ?? control.write)(color),
  });
}

/**
 * @description
 * Tell a color of a palette from the others that are listed
 *
 * @param named - What is followed
 * @returns What tells it
 */
function toNamedKey(named: INamedColor): string {
  return [named.palette, named.color, named.alpha].filter(isDefined).join(".");
}

/**
 * @description
 * Make the row that has a color follow one of a palette
 *
 * @param control - What is set
 * @param following - What it has to do with palettes
 * @param palette - The palette
 * @param named - What it is to follow
 * @param isWhole - Whether the row names what is set too
 * @returns The item, or null where the palette has no such color
 */
function toNamedItem(control: IMenuColor, following: IMenuFollowing, palette: IPalette, named: INamedColor, isWhole: boolean): TNullable<IMenuItem> {
  const color = getNamedColor([palette], named);
  const followed = findPaletteColor([palette], named);

  if (color === null || followed === undefined) {
    return null;
  }

  const name = writeAlone(followed.name, named);

  return {
    ...toValueItem(control, toNamedKey(named), isWhole ? `${control.title}: ${name}` : name, name, {
      value: formatHexColor(color),
      mark: { kind: EMenuMark.COLOR, color, isNamed: true },
      problem: control.problem?.() ?? null,
      run: () => following.write(named),
      show: () => following.show(named),
    }),
    place: palette.name,
  };
}

/**
 * @description
 * List the colors of the palettes something can follow, each palette under its name
 *
 * @param control - What is set
 * @returns The sections, none where it follows nothing
 */
function listNamedSections(control: IMenuColor): ReadonlyArray<IMenuSection> {
  const { following } = control;

  return following === undefined
    ? []
    : readPalettes().map(({ palette }) => ({ title: palette.name, rows: palette.colors.map(color => toNamedItem(control, following, palette, toNamedColor(palette, color), false)).filter(isDefined) }));
}

/**
 * @description
 * Make the row that has a color follow the one of a palette whose name was typed, such as gold, gold 50% or Los_Santos.gold
 *
 * @param control - What is set
 * @param text - What was typed
 * @param isWhole - Whether the row names what is set too
 * @returns The item, or null when no palette has a color of that name
 */
function readNamedItem(control: IMenuColor, text: string, isWhole: boolean): TNullable<IMenuItem> {
  const { following } = control;
  const palettes = readPalettes().map(({ palette }) => palette);
  const named = following === undefined ? null : readNamed(text, palettes, following.read());
  const palette = palettes.find(({ id }) => id === named?.palette);

  return following === undefined || named === null || palette === undefined ? null : toNamedItem(control, following, palette, named, isWhole);
}

/**
 * @description
 * Make the row that sets a text that was typed
 *
 * @param control - What is set
 * @param text - What was typed
 * @param isWhole - Whether the row names what is set too
 * @returns The item, which says what is wrong with the text when something is
 */
function toTextItem(control: IMenuText, text: string, isWhole: boolean): IMenuItem {
  const problem = control.problem?.() ?? control.check?.(text) ?? null;

  return toValueItem(control, TYPED, isWhole ? `${control.title}: ${text}` : t("commandMenu.setItToText", { text }), text, {
    problem,
    run: () => control.write(text),
    show: problem === null ? () => (control.show ?? control.write)(text) : undefined,
  });
}

/**
 * @description
 * Make the row that sets something to what was typed after its name, such as "x 320" or "font pricedown"
 *
 * @param control - What is set
 * @param text - What was typed after its name
 * @returns The items, none when what was typed is no value of it
 */
export function readTypedValue(control: TMenuControl, text: string): ReadonlyArray<IMenuItem> {
  switch (control.kind) {
    case EMenuControl.SWITCH: {
      const isOn = readSwitch(text);

      return isOn === null
        ? []
        : [toValueItem(control, isOn ? "on" : "off", t("common.titleIsState", { title: control.title, state: isOn ? t("common.on") : t("common.off") }), isOn ? t("commandMenu.control.on") : t("commandMenu.control.off"), { problem: control.problem?.() ?? null, run: () => control.write(isOn) })];
    }

    case EMenuControl.CHOICE: {
      const taken = control.take?.(text) ?? null;
      const options = control.options();
      const known = new Map(options.map(option => [toOptionItem(control, option), option]));
      const found = sortItems(scoreItems(Array.from(known.keys()), toSearch(text), false)).slice(0, OPTIONS_TYPED).map(({ item }) => known.get(item)).filter(isDefined);

      return [...taken === null || found.some(option => option.id === taken.id) ? [] : [taken], ...found].map(option => toWholeOptionItem(control, option));
    }

    case EMenuControl.NUMBERS: {
      const typed = toNumbersItem(control, text, true);

      return typed === null ? findOffers(control, text).map(offer => toWholeOfferItem(control, offer)) : [typed];
    }

    case EMenuControl.COLOR: {
      // Digits alone are a color here when they can be nothing else, where a field of one takes any number.
      const color = /^\s*[+-]?\d+\s*$/.test(text) && !isBareColor(text.trim()) ? null : readMenuColor(text);

      return [readNamedItem(control, text, true), color === null ? null : toColorItem(control, TYPED, `${control.title}: ${formatHexColor(color)}`, color)].filter(isDefined);
    }

    case EMenuControl.TEXT:
      return text === "" ? [] : [toTextItem(control, text, true)];
  }
}

/**
 * @description
 * Tell what of a choice is listed: its values under the names of their groups, and then what else is done in the same place
 *
 * @param control - What is set
 * @returns The sections
 */
function toChoiceSections(control: IMenuChoice): ReadonlyArray<IMenuSection> {
  const headings = groupBy(control.options(), option => option.heading ?? "");

  return [
    ...Array.from(headings, ([heading, options]) => ({ title: heading === "" ? null : heading, rows: options.map(option => toOptionItem(control, option)) })),
    { title: null, rows: control.others?.() ?? [] },
  ];
}

/**
 * @description
 * List what a choice has for what is typed: its values that answer to it, and the value that is typed when the choice takes one it does not list
 *
 * @param control - What is set
 * @param text - What is typed
 * @returns What to list
 */
function listChoice(control: IMenuChoice, text: string): IMenuListing {
  const taken = text.trim() === "" ? null : control.take?.(text) ?? null;
  const listing = filterSections(toChoiceSections(control), text);

  if (taken === null) {
    return listing;
  }

  const row = toOptionItem(control, taken);
  const rest = listing.isNear === true ? [] : listing.sections.map(section => ({ ...section, rows: section.rows.filter(item => item.id !== row.id) }));

  return { sections: [{ title: null, rows: [row] }, ...rest], note: null };
}

/**
 * @description
 * List what something set to numbers has for what is typed: the numbers that are typed, or the ones that are offered
 *
 * @param control - What is set
 * @param text - What is typed
 * @returns What to list, with what can be typed while there are no numbers
 */
function listNumbers(control: IMenuNumbers, text: string): IMenuListing {
  const typed = toNumbersItem(control, text, false);

  if (typed !== null) {
    return { sections: [{ title: null, rows: [typed] }], note: null };
  }

  const rows = (text.trim() === "" ? control.offers ?? [] : findOffers(control, text)).map(offer => toOfferItem(control, offer));
  const labels = control.parts.map(part => part.label);
  const asked = labels.length === 1 ? t("commandMenu.aNumber") : listWords(labels);

  const isNamed = text.trim() !== "" && rows.length > 0;

  return { sections: rows.length === 0 ? [] : [{ title: null, rows }], note: isNamed ? null : t("commandMenu.typeAskedAsInExample", { asked, example: control.example }) };
}

/**
 * @description
 * The colors that have a name, each as a word for word name, in the order they are listed in
 */
const NAMED: ReadonlyArray<readonly [name: string, color: number]> = Object.entries(COLOR_NAMES);

/**
 * @description
 * List the colors the document has, each once, in the order they are first in it
 *
 * @returns The colors
 */
function listDocumentColors(): ReadonlyArray<number> {
  return Array.from(new Set(listOwnColors(useDocumentStore.getState().history.present.state)));
}

/**
 * @description
 * What is said on the level of a color of what can be typed there
 */
const COLOR_NOTE = t("commandMenu.typeAColorAsInF2c14eOr");

/**
 * @description
 * List what something set to a color has for what is typed: the color that is typed, those of the palettes, those of the document, and those that have a name everywhere.
 * A name can be one of a palette and one that is known everywhere, as gold is: that of the palette comes first.
 * What is typed after # or 0x is a color that is not whole yet, and no name.
 *
 * @param control - What is set
 * @param text - What is typed
 * @returns What to list
 */
function listColors(control: IMenuColor, text: string): IMenuListing {
  const typed = text.trim() === "" ? null : readMenuColor(text);
  const now = control.read();
  const known = Array.from(new Set([...now === null ? [] : [now], ...listDocumentColors()])).slice(0, COLORS_SHOWN);

  const palettes = listNamedSections(control);
  const meant = text.trim() === "" ? null : readNamedItem(control, text, false);

  if (typed !== null || meant !== null) {
    const found = filterSections(palettes, text);
    const others = found.isNear === true ? [] : found.sections.flatMap(({ rows }) => rows).filter(({ id }) => id !== meant?.id);
    const rows = [meant, typed === null ? null : toColorItem(control, TYPED, t("commandMenu.setItToTyped", { typed: formatHexColor(typed) }), typed), ...others].filter(isDefined);

    return { sections: [{ title: null, rows }], note: null };
  }

  if (/^\s*(?:#|0x)/i.test(text)) {
    return { sections: [], note: COLOR_NOTE };
  }

  const listing = filterSections([
    ...palettes,
    { title: t("commandMenu.inTheDocument"), rows: known.map(color => toColorItem(control, formatHexColor(color), formatHexColor(color), color)) },
    { title: t("commandMenu.control.byName"), rows: NAMED.map(([name, color]) => toColorItem(control, name, `${name.charAt(0).toUpperCase()}${name.slice(1)}`, color)) },
  ], text);

  return text.trim() === "" ? { ...listing, note: t("commandMenu.colornoteOrPickOne", { colorNote: COLOR_NOTE }) } : listing;
}

/**
 * @description
 * Tell what the field says while nothing is typed on the level of something that is set
 *
 * @param control - What is set
 * @returns The value it has now, or what to type
 */
function toPlaceholder(control: TMenuControl): string {
  if (control.kind === EMenuControl.CHOICE) {
    return control.placeholder ?? t("commandMenu.searchTheValues");
  }

  return (control.kind === EMenuControl.NUMBERS ? control.placeholder : undefined) ?? describeControl(control);
}

/**
 * @description
 * Tell which row of the level of something is the value it has now
 *
 * @param control - What is set
 * @returns The id of the row, whether or not it is listed, or null when there is none
 */
function findChosen(control: TMenuControl): TNullable<string> {
  const value = control.read();

  if (value === null || control.kind === EMenuControl.TEXT) {
    return null;
  }

  const named = control.kind === EMenuControl.COLOR ? control.following?.read() ?? null : null;

  if (named !== null) {
    return `${control.id}=${toNamedKey(named)}`;
  }

  return `${control.id}=${control.kind === EMenuControl.COLOR ? formatHexColor(Number(value)) : Array.isArray(value) ? value.join(" ") : String(value)}`;
}

/**
 * @description
 * Make the level on which something is set
 *
 * @param control - What is set
 * @returns The level
 */
export function toControlPage(control: Exclude<TMenuControl, IMenuSwitch>): IMenuPage {
  /**
   * @description
   * List what the level has for what is typed
   *
   * @param text - What is typed
   * @returns What to list
   */
  const list = (text: string): IMenuListing => {
    switch (control.kind) {
      case EMenuControl.CHOICE:
        return listChoice(control, text);

      case EMenuControl.NUMBERS:
        return listNumbers(control, text);

      case EMenuControl.COLOR:
        return listColors(control, text);

      case EMenuControl.TEXT:
        return { sections: [{ title: null, rows: text === "" && control.check === undefined ? [] : [toTextItem(control, text, false)] }], note: null };
    }
  };

  return {
    id: control.id,
    title: control.title,
    placeholder: toPlaceholder(control),
    start: control.kind === EMenuControl.TEXT ? control.read() ?? "" : undefined,
    isReplaced: true,
    isFreeName: control.kind === EMenuControl.TEXT && control.isFreeName === true,
    list,
    chosen: () => findChosen(control),
    trial: control.trial,
  };
}

/**
 * @description
 * Make the row of something that is set: it says what it is set to. Something that is on or off is switched there,
 * and anything else opens the level its value is chosen or typed on.
 *
 * @param control - What is set
 * @returns The item
 */
export function toControlItem(control: TMenuControl): IMenuItem {
  const { id, title, group, words, place, rare, twin, weight } = control;
  const base = { id, title, group, words, place, rare, twin, weight, problem: control.problem?.() ?? null };

  if (control.kind !== EMenuControl.SWITCH) {
    const color = control.kind === EMenuControl.COLOR ? control.read() : null;

    return {
      ...base,
      value: describeControl(control),
      swatch: color ?? undefined,
      isNamed: control.kind === EMenuControl.COLOR && (control.following?.read() ?? null) !== null,
      open: () => toControlPage(control),
    };
  }

  const active = control.read();

  return {
    ...base,
    active,
    stays: true,
    returns: true,
    run: () => control.write(active !== true),
    said: () => `${title}: ${describeControl(control)}`,
  };
}

/**
 * @description
 * Make the rows of the values of something, each found by its own name beside everything else, such as Pricedown for a font
 * and 1080p for the screen. They are only listed when they are searched for.
 *
 * @param control - What is set
 * @returns The items
 */
export function toChoiceItems(control: TMenuControl): ReadonlyArray<IMenuItem> {
  const base = { place: control.place, rare: true, weight: (control.weight ?? 0) - 10 };

  if (control.kind === EMenuControl.NUMBERS) {
    return (control.offers ?? []).flatMap((offer) => {
      const [name, ...others] = offer.names ?? [];

      return name === undefined ? [] : [{ ...toWholeOfferItem(control, offer), ...base, sought: name, words: others.join(", ") }];
    });
  }

  return control.kind === EMenuControl.CHOICE && control.take === undefined && control.options().length <= OPTIONS_LISTED
    ? control.options().map(option => ({ ...toWholeOptionItem(control, option), ...base, weight: base.weight + (option.weight ?? 0), sought: option.label }))
    : [];
}
