import type { TTextValues } from "../types/language.type.ts";

import { invariant } from "@eoussama/core";



/**
 * @description
 * The rules by which each language picks the form of a word for a number, by the tag of the language
 */
const RULES = new Map<string, Intl.PluralRules>();

/**
 * @description
 * Get the rules by which a language picks the form of a word for a number
 *
 * @param language - The tag of the language
 * @returns The rules
 */
function getRules(language: string): Intl.PluralRules {
  const rules = RULES.get(language) ?? new Intl.PluralRules(language);

  RULES.set(language, rules);

  return rules;
}

/**
 * @description
 * Find where a brace closes that was opened in a text. One behind a backslash is a letter like any other.
 *
 * @param text - The text
 * @param start - Where the brace opens
 * @returns Where it closes
 */
function findEnd(text: string, start: number): number {
  let depth = 0;

  for (let index = start; index < text.length; index++) {
    const letter = text[index];

    if (letter === "\\") {
      index++;
    }
    else if (letter === "{") {
      depth++;
    }
    else if (letter === "}" && --depth === 0) {
      return index;
    }
  }

  invariant(false, `A brace is not closed in "${text}"`);

  return text.length;
}

/**
 * @description
 * Read the forms of a gap that says one thing or another, each a name and what is said between braces
 *
 * @param source - The forms, as they are written
 * @returns What is said, by the name of each form
 */
function readForms(source: string): Map<string, string> {
  const forms = new Map<string, string>();

  for (let index = source.indexOf("{"), last = 0; index !== -1; index = source.indexOf("{", last)) {
    const end = findEnd(source, index);

    forms.set(source.slice(last, index).trim(), source.slice(index + 1, end));
    last = end + 1;
  }

  return forms;
}

/**
 * @description
 * Read the number a form is picked by. One that was written for a person already has marks between its digits.
 *
 * @param value - The number, or how it is written
 * @returns The number
 */
function toNumber(value: number | string): number {
  return typeof value === "number" ? value : Number(value.replaceAll(/\D/g, ""));
}

/**
 * @description
 * Fill a gap of a text
 *
 * @param gap - What stands between its braces
 * @param values - What is put into the gaps
 * @param language - The tag of the language, whose rules count
 * @returns What stands in its place
 */
function fill(gap: string, values: TTextValues, language: string): string {
  const [head = "", kind = ""] = gap.split(",", 2).map(part => part.trim());
  const [name = "", change] = head.split(":");
  const value = values[name];

  invariant(value !== undefined, `Nothing was given for {${gap}}`);

  if (kind === "") {
    return change === "lower" ? String(value).toLocaleLowerCase(language) : String(value);
  }

  const forms = readForms(gap.slice(gap.indexOf(",", gap.indexOf(",") + 1) + 1));
  const form = forms.get(kind === "plural" ? `=${value}` : String(value))
    ?? (kind === "plural" ? forms.get(getRules(language).select(toNumber(value))) : undefined)
    ?? forms.get("other");

  invariant(form !== undefined, `{${gap}} says nothing for ${value}`);

  return format(kind === "plural" ? form.replaceAll("#", String(value)) : form, values, language);
}

/**
 * @description
 * Put values into the gaps of a text:
 *
 * - `{name}` is the value of that name, and `{name:lower}` the same in small letters.
 * - `{count, plural, one {# color} other {# colors}}` is the form the language has for that number, with the number in the place of `#`.
 *   `=0 {…}` is for one number alone.
 * - `{kind, select, box {…} other {…}}` is what goes with that value.
 *
 * A brace that is meant as one has a backslash before it.
 *
 * @param text - The text
 * @param values - What is put into the gaps
 * @param language - The tag of the language, whose rules count
 * @returns The text with no gap left
 */
export function format(text: string, values: TTextValues, language: string): string {
  let said = "";

  for (let index = 0; index < text.length; index++) {
    const letter = text[index]!;

    if (letter === "\\") {
      said += text[++index] ?? "";
    }
    else if (letter === "{") {
      const end = findEnd(text, index);

      said += fill(text.slice(index + 1, end), values, language);
      index = end;
    }
    else {
      said += letter;
    }
  }

  return said;
}
