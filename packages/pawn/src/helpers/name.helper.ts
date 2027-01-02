import { EScope, isVariableName } from "@satd/model";

import { FALLBACK_NAME, FUNCTION_PREFIXES, MAX_NAME_LENGTH, RESERVED_WORDS } from "../consts/index.ts";



/**
 * @description
 * Check if a name is one a Pawn variable can have, by the model's rule for the name of a TextDraw:
 * letters, digits, underscores and at signs, a letter or an underscore first, 31 characters at most,
 * and not a name the compiler has a use for already.
 * An underscore alone is not a name: the compiler reads it as something else.
 * A name that starts with an at sign is not one either. The compiler makes a variable public when its name does,
 * and refuses an array that is public, which is what a per-player TextDraw and an array of TextDraws are declared as.
 *
 * @param name - The name to check
 * @returns True if the name is a valid Pawn symbol for a variable, false otherwise
 */
export function isPawnName(name: string): boolean {
  return isVariableName(name);
}

/**
 * @description
 * Put an underscore in the place of whatever a symbol cannot hold
 *
 * @param name - The name
 * @returns The name with letters, digits, underscores and at signs alone
 */
function fillPawnName(name: string): string {
  return name.trim().replace(/[^\w@]/g, "_");
}

/**
 * @description
 * Make a name one a Pawn variable can have, changing as little of it as that takes.
 * Whatever a symbol cannot hold becomes an underscore, a name that starts with a digit or an at sign gets one
 * in front, a name the compiler has a use for gets one behind, and a name longer than 31 characters is cut.
 * A name that is valid comes back as it is.
 *
 * @param name - The name to make valid
 * @returns The name as a valid Pawn symbol
 */
export function toPawnName(name: string): string {
  if (isPawnName(name)) {
    return name;
  }

  const filled = fillPawnName(name);
  const started = /^[\d@]/.test(filled) ? `_${filled}` : filled;
  const cut = started.slice(0, MAX_NAME_LENGTH);

  if (/^[_@]*$/.test(cut)) {
    return FALLBACK_NAME;
  }

  return RESERVED_WORDS.includes(cut) ? `${cut}_` : cut;
}

/**
 * @description
 * Tell what the functions of an export are named after, behind what the name of each starts with: a valid symbol, cut so that every one fits in what the compiler keeps of a name
 *
 * @param functionName - What the user has them named after
 * @returns The end of all of their names
 */
export function toFunctionBase(functionName: string): string {
  const [longest] = FUNCTION_PREFIXES[EScope.GLOBAL];

  return toPawnName(functionName).slice(0, MAX_NAME_LENGTH - longest.length);
}

/**
 * @description
 * Shorten names that belong together, such as those of the places of one array, so that each fits in 31 characters.
 * A name that is too long is cut where it is the same as the others: at the end of the words all of them start with.
 * What tells them apart, which is at the end of most, stays whole: Info_E_PLAYER_CHOICES_CALL and Info_E_PLAYER_CHOICES_FOLD
 * become names that end in CALL and FOLD. Where that alone is too long, the words in front are left out, and the rest is cut the same way.
 * A name that is alone, or that nothing is left to cut of, is given back as it is.
 *
 * @param names - The names, which need not be valid
 * @returns The names in the same order, those that fit as they were
 */
export function shortenPawnNames(names: ReadonlyArray<string>): Array<string> {
  const filled = names.map(fillPawnName);
  const words = filled.map(name => name.split("_"));
  const long = words.filter((_, index) => (filled[index] ?? "").length > MAX_NAME_LENGTH);
  const [first = []] = words;
  const differs = first.findIndex((word, at) => words.some(other => other[at] !== word || other.length <= at + 1));

  if (long.length === 0 || new Set(filled).size === 1 || differs < 1) {
    return [...names];
  }

  const rests = words.map(all => all.slice(differs).join("_"));
  const room = MAX_NAME_LENGTH - 1 - Math.max(...long.map(all => all.slice(differs).join("_").length));

  if (room > 0) {
    const head = first.slice(0, differs).join("_").slice(0, room).replace(/_+$/, "");

    return names.map((name, index) => (filled[index] ?? "").length > MAX_NAME_LENGTH ? `${head}_${rests[index]}` : name);
  }

  const shortened = [...names];

  for (const word of new Set(words.map(all => all[differs]))) {
    const places = words.flatMap((all, index) => all[differs] === word ? [index] : []);
    const found = shortenPawnNames(places.map(index => rests[index] ?? ""));

    places.forEach((index, at) => {
      shortened[index] = (filled[index] ?? "").length > MAX_NAME_LENGTH ? found[at] ?? "" : names[index] ?? "";
    });
  }

  return shortened;
}

/**
 * @description
 * Find the first name a base can take that no symbol has yet: the base itself, then the base with _2 behind it,
 * then _3, and so on. The base is cut where the number would not fit in 31 characters.
 *
 * @param base - The name to start from, a valid Pawn symbol
 * @param taken - The names that are taken
 * @returns The base, or the base with the first number that makes it a name of its own
 */
export function toFreePawnName(base: string, taken: ReadonlySet<string>): string {
  let name = base;

  for (let count = 2; taken.has(name); count++) {
    const suffix = `_${count}`;

    name = `${base.slice(0, MAX_NAME_LENGTH - suffix.length)}${suffix}`;
  }

  return name;
}

/**
 * @description
 * Make a list of names valid Pawn symbols that are each one of a kind, in the order they are given.
 * A name that is valid, and that no name before it and no reserved name has, is kept as it is, whatever the
 * other names need. Every other name is made valid, and numbered when the result is taken.
 *
 * @param names - The names to make valid and unique
 * @param reserved - Names that none of them may take, such as the ones the code around them uses
 * @returns The names as valid Pawn symbols, one for each name given and in the same order
 */
export function toPawnNames(names: ReadonlyArray<string>, reserved: ReadonlyArray<string> = []): Array<string> {
  const taken = new Set(reserved);
  const kept = names.map((name) => {
    const isKept = isPawnName(name) && !taken.has(name);

    if (isKept) {
      taken.add(name);
    }

    return isKept;
  });

  return names.map((name, index) => {
    if (kept[index] === true) {
      return name;
    }

    const free = toFreePawnName(toPawnName(name), taken);

    taken.add(free);

    return free;
  });
}

/**
 * @description
 * Give each thing of a list a valid Pawn symbol of its own, made from the name it has.
 * The names are made as a list of names is: one that is valid and that nothing before it has is kept.
 *
 * @param items - The things to name, in order
 * @param toName - How the name of a thing is read
 * @param reserved - Names that none of them may take
 * @returns Each thing with its name, in the same order
 */
export function withPawnNames<T>(items: ReadonlyArray<T>, toName: (item: T) => string, reserved: ReadonlyArray<string> = []): Array<readonly [item: T, name: string]> {
  const names = toPawnNames(items.map(toName), reserved);

  return items.flatMap((item, index) => names.slice(index, index + 1).map((name): readonly [T, string] => [item, name]));
}
