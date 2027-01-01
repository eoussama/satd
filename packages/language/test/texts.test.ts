import type { TLanguage, TTexts } from "../src/types/language.type.ts";

import { describe, expect, it } from "vitest";
import { LANGUAGES } from "../src/consts/language.const.ts";
import { format } from "../src/helpers/format.helper.ts";
import { loadLanguage } from "../src/helpers/load.helper.ts";
import { getSpoken } from "../src/helpers/text.helper.ts";
import english from "../src/texts/en.json" with { type: "json" };



/**
 * @description
 * What a text is made of besides its words: the names of its gaps, and the forms of each gap that has some
 */
interface IParts {
  readonly names: Set<string>;
  readonly forms: Array<{ readonly kind: string; readonly names: ReadonlyArray<string> }>;
}

/**
 * @description
 * Numbers that between them have every form of every language, each with a name for one number alone among them
 */
const NUMBERS = [0, 1, 2, 3, 4, 5, 7, 11, 12, 20, 21, 22, 25, 100, 101, 102, 111, 1_000_000];

/**
 * @description
 * What has to stand in a text just as it stands in the English one: codes, names of files, and what scripts are made of
 */
const KEPT = /~[a-z<>]~|#[A-F0-9]{6}\b|0x[A-Z0-9]+|\b[\w-]+\.(?:exe|txd|dff|img|dat|pwn|inc)\b|@name|@group|\$\w+|TD_COLOR_GOLD|SelectTextDraw|AddCharModel|AddSimpleModel|\/pagesize|\/hudscalefix|#pragma ctrlchar|Windows-125\d/gi;

/**
 * @description
 * Find where a brace closes
 *
 * @param text - The text
 * @param start - Where it opens
 * @returns Where it closes, which is past the end where it does not
 */
function findEnd(text: string, start: number): number {
  let depth = 0;

  for (let index = start; index < text.length; index++) {
    if (text[index] === "\\") {
      index++;
    }
    else if (text[index] === "{") {
      depth++;
    }
    else if (text[index] === "}" && --depth === 0) {
      return index;
    }
  }

  return text.length;
}

/**
 * @description
 * Read what a text is made of besides its words
 *
 * @param text - The text
 * @param parts - What was read of it so far
 * @returns The gaps with their forms
 */
function read(text: string, parts: IParts = { names: new Set(), forms: [] }): IParts {
  for (let index = 0; index < text.length; index++) {
    if (text[index] === "\\") {
      index++;
      continue;
    }

    if (text[index] !== "{") {
      continue;
    }

    const end = findEnd(text, index);
    const [, name = "", kind = "", rest = ""] = /^(\w+)(?::lower)?(?:,\s*(plural|select),([\s\S]*))?$/.exec(text.slice(index + 1, end)) ?? [];

    parts.names.add(name);

    if (kind !== "") {
      const names: Array<string> = [];

      for (let at = rest.indexOf("{"), last = 0; at !== -1; at = rest.indexOf("{", last)) {
        const close = findEnd(rest, at);

        names.push(rest.slice(last, at).trim());
        read(rest.slice(at + 1, close), parts);
        last = close + 1;
      }

      parts.forms.push({ kind, names });
    }

    index = end;
  }

  return parts;
}

/**
 * @description
 * Get everything that is said in a language
 *
 * @param language - The language
 * @returns Its texts
 */
async function getTexts(language: TLanguage): Promise<TTexts> {
  await loadLanguage(language);

  return getSpoken().texts;
}

describe.each(LANGUAGES.map(({ id }) => id))("the texts in %s", (language) => {
  it("should be those the English has, none less and none more, in the same order", async () => {
    expect(Object.keys(await getTexts(language))).toEqual(Object.keys(english));
  });

  it("should each say something, with nothing blank around it", async () => {
    expect(Object.entries(await getTexts(language)).filter(([, text]) => text === "" || text !== text.trim())).toEqual([]);
  });

  it("should have the gaps the English has", async () => {
    const texts = await getTexts(language);
    const wrong = Object.entries(english).filter(([key, text]) => {
      const names = read(texts[key as keyof TTexts]).names;
      const asked = read(text).names;

      return names.size !== asked.size || [...names].some(name => !asked.has(name));
    });

    expect(wrong.map(([key]) => key)).toEqual([]);
  });

  it("should have every form of a number the language has, and none it has not", async () => {
    const needed = new Intl.PluralRules(language).resolvedOptions().pluralCategories;
    // What counts in millions has a form of its own in these, which reads like the others and is never reached here.
    const optional = new Set(["es", "fr", "it", "pt-BR"].includes(language) ? ["many"] : []);
    const wrong = Object.entries(await getTexts(language)).filter(([, text]) => read(text).forms.some(({ kind, names }) => kind === "plural"
      ? needed.some(form => !names.includes(form) && !optional.has(form)) || names.some(name => !name.startsWith("=") && !needed.includes(name as Intl.LDMLPluralRule))
      : !names.includes("other")));

    expect(wrong).toEqual([]);
  });

  it("should leave no brace behind, whatever number is put in", async () => {
    const wrong: Array<string> = [];

    for (const [key, text] of Object.entries(await getTexts(language))) {
      for (const number of read(text).forms.length > 0 ? NUMBERS : [3]) {
        const said = format(text, Object.fromEntries([...read(text).names].map(name => [name, number])), language);

        if (said.trim() === "" || (/[{}]/.test(said) && !/\\[{}]/.test(text))) {
          wrong.push(key);
        }
      }
    }

    expect(wrong).toEqual([]);
  });

  it("should keep the codes, the files and the names of scripts as they are", async () => {
    const texts = await getTexts(language);
    const wrong = Object.entries(english).filter(([key, text]) => !/Words$|^commandMenu\./.test(key) && [...text.matchAll(KEPT)].some(([kept]) => !texts[key as keyof TTexts].includes(kept)));

    expect(wrong.map(([key]) => key)).toEqual([]);
  });
});

describe("the texts of all languages together", () => {
  it("should have each text once: what reads the same in every language is one text, and has one key", async () => {
    const keys = new Map<string, Array<string>>();
    const all = new Map<TLanguage, TTexts>();

    for (const { id } of LANGUAGES) {
      all.set(id, await getTexts(id));
    }

    for (const key of Object.keys(english) as Array<keyof TTexts>) {
      const said = JSON.stringify([...all.values()].map(texts => texts[key]));

      keys.set(said, [...keys.get(said) ?? [], key]);
    }

    expect([...keys.values()].filter(({ length }) => length > 1)).toEqual([]);
  });
});
