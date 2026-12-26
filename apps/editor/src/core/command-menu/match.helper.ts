import { MENU_FILLERS, MENU_SPELLINGS } from "../consts/menu.const.ts";



/**
 * @description
 * A text as it is searched: every letter small and with no accent on it, one for one with those of the text,
 * and where each of its words starts
 */
export interface IFoldedText {

  /**
   * @description
   * The text, letter for letter
   */
  readonly letters: string;

  /**
   * @description
   * Where each word starts, in order. A capital after a small letter starts one, and so does a digit after a letter,
   * so that the parts of a name such as SpeedoMeter2 are words.
   */
  readonly starts: ReadonlyArray<number>;

  /**
   * @description
   * The first letter of each word, one after the other
   */
  readonly initials: string;

  /**
   * @description
   * The words with nothing between them, for one that is typed together that is written apart, such as samp for SA-MP
   */
  readonly joined: string;
}

/**
 * @description
 * Something that can be searched for, ready to be held against many searches
 */
export interface ISearchable {

  /**
   * @description
   * What it is called
   */
  readonly title: IFoldedText;

  /**
   * @description
   * Each of the other names it goes by
   */
  readonly words: ReadonlyArray<IFoldedText>;

  /**
   * @description
   * Where it belongs, or null when that is not said
   */
  readonly place: IFoldedText | null;

  /**
   * @description
   * Which letters and digits any of it has, a bit for each, which tells at once that a word is nowhere in it
   */
  readonly mask: number;
}

/**
 * @description
 * A word that is searched for
 */
interface ISearchWord {

  /**
   * @description
   * The word, folded
   */
  readonly letters: string;

  /**
   * @description
   * Which letters and digits it has, told as those of what is searched
   */
  readonly mask: number;
}

/**
 * @description
 * What is searched for
 */
export interface ISearch {

  /**
   * @description
   * What was typed, folded, with a single space between its words
   */
  readonly whole: string;

  /**
   * @description
   * The words of it, each with the other way the editor writes it, if there is one
   */
  readonly words: ReadonlyArray<ReadonlyArray<ISearchWord>>;
}

/**
 * @description
 * How well a word that is typed answers to a text: the very word, the start of one, a word without its vowels, several words
 * typed together, a part of one, the first letters of several, a word with other letters left out, and one with a slip of a finger in it
 */
const SCORES = { word: 100, start: 78, vowels: 76, joined: 74, part: 52, initials: 50, sparse: 42, slip: 30 } as const;

/**
 * @description
 * How much of its score a word is worth that is found in another name of something, or in where it belongs, and not in its title
 */
const SHARES = { words: 0.8, place: 0.45 } as const;

/**
 * @description
 * What everything typed adds when it is the whole title, the start of it, or the whole of another name
 */
const WHOLES = { title: 40, start: 14, words: 14 } as const;

/**
 * @description
 * How long a name can be for letters to be left out of it, or a finger to slip. Anything can be found so in a whole sentence.
 */
const NAME_LENGTH = 40;

/**
 * @description
 * What a letter or a digit of any writing is
 */
const LETTER = /[\p{L}\p{N}]/u;

/**
 * @description
 * A text in the letters of English, with digits and signs, each of which stays a single one when it is made small
 */
// eslint-disable-next-line no-control-regex
const PLAIN = /^[\u0000-\u007F]*$/;

/**
 * @description
 * What is left out of a word that is cut short, as in fnt
 */
const VOWELS = /^[aeiouy]*$/;

/**
 * @description
 * Check if a character of a folded text is a letter or a digit
 *
 * @param character - The character
 * @returns True if it is, false otherwise
 */
function isLetter(character: string): boolean {
  return (character >= "a" && character <= "z") || (character >= "0" && character <= "9") || (character > "\u007F" && LETTER.test(character));
}

/**
 * @description
 * Bring a letter to the one it is searched as: small, and without an accent
 *
 * @param letter - The letter
 * @returns The letter it is searched as, which is always a single one
 */
function foldLetter(letter: string): string {
  if (letter <= "\u007F") {
    return letter.toLowerCase();
  }

  return letter.normalize("NFD").charAt(0).toLowerCase().charAt(0);
}

/**
 * @description
 * Fold a text into what it is searched as
 *
 * @param text - The text
 * @returns The folded text
 */
export function foldText(text: string): IFoldedText {
  const starts: Array<number> = [];
  const small = text.toLowerCase();
  // Nearly every name is in plain letters, and is folded as a whole. A letter of another writing can be two once it is small.
  const letters = PLAIN.test(text) ? small : Array.from({ length: text.length }, (_, index) => foldLetter(text.charAt(index))).join("");
  let joined = "";
  let isIn = false;
  let wasDigit = false;
  let wasCapital = false;

  for (let index = 0; index < letters.length; index++) {
    const letter = letters.charAt(index);
    const isOne = isLetter(letter);
    const isDigit = letter >= "0" && letter <= "9";
    const isCapital = isOne && !isDigit && text.charAt(index) !== letter && text.charAt(index) === text.charAt(index).toUpperCase();

    if (isOne && (!isIn || isDigit !== wasDigit || (isCapital && !wasCapital))) {
      starts.push(index);
    }

    if (isOne) {
      joined += letter;
    }

    isIn = isOne;
    wasDigit = isDigit;
    wasCapital = isCapital;
  }

  return { letters, starts, initials: starts.map(start => letters.charAt(start)).join(""), joined };
}

/**
 * @description
 * Tell which letters and digits a folded text has
 *
 * @param letters - The folded text
 * @returns A number with a bit set for each: one for every letter from a to z, and the others for the digits, two by two
 */
export function toMask(letters: string): number {
  let mask = 0;

  for (let index = 0; index < letters.length; index++) {
    const code = letters.charCodeAt(index);

    if (code >= 97 && code <= 122) {
      mask |= 1 << (code - 97);
    }
    else if (code >= 48 && code <= 57) {
      mask |= 1 << (26 + ((code - 48) >> 1));
    }
  }

  return mask;
}

/**
 * @description
 * Make something ready to be searched for
 *
 * @param title - What it is called
 * @param words - The other names it goes by, with a comma between one and the next
 * @param place - Where it belongs
 * @returns What is held against a search
 */
export function toSearchable(title: string, words: string = "", place: string = ""): ISearchable {
  const [name, others, home] = [foldText(title), words === "" ? [] : words.split(/\s*,\s*/).map(foldText), place === "" ? null : foldText(place)];

  return {
    title: name,
    words: others,
    place: home,
    mask: [...others, ...home === null ? [] : [home]].reduce((mask, { letters }) => mask | toMask(letters), toMask(name.letters)),
  };
}

/**
 * @description
 * Read what is searched for from what is typed. Whatever is no letter and no digit only stands between two words.
 *
 * @param text - What is typed
 * @returns What is searched for, which has no word when nothing to search for was typed
 */
export function toSearch(text: string): ISearch {
  const words = foldText(text).letters.split(/[^\p{L}\p{N}]+/u).filter(word => word !== "");

  return {
    whole: words.join(" "),
    words: words.map((word) => {
      const other = Object.hasOwn(MENU_SPELLINGS, word) ? MENU_SPELLINGS[word] : undefined;

      return (other === undefined ? [word] : [word, other]).map(letters => ({ letters, mask: toMask(letters) }));
    }),
  };
}

/**
 * @description
 * Find the end of the word that starts at a place of a text
 *
 * @param text - The text
 * @param start - Where the word starts
 * @returns The place after its last letter
 */
function findWordEnd(text: IFoldedText, start: number): number {
  const { letters, starts } = text;
  const next = starts[starts.indexOf(start) + 1] ?? letters.length;
  let end = next;

  // What stands between two words is no letter of either.
  while (end > start && !isLetter(letters.charAt(end - 1))) {
    end--;
  }

  return end;
}

/**
 * @description
 * Go along a text with the letters of a word, in order, where some of the letters of the text may be left out:
 * from any letter the next one is right after it, further on in the same word, or the first of a later word.
 * The way with the fewest jumps is taken.
 *
 * @param word - The word
 * @param text - The text
 * @returns The place of each letter of the word, or null when there is no such way
 */
function findSparse(word: string, text: IFoldedText): ReadonlyArray<number> | null {
  const { letters, starts } = text;
  const isStart = new Set(starts);
  let costs = new Map<number, { readonly cost: number; readonly path: ReadonlyArray<number> }>();

  starts.forEach((start) => {
    if (letters.charAt(start) === word.charAt(0)) {
      costs.set(start, { cost: 0, path: [start] });
    }
  });

  for (let index = 1; index < word.length && costs.size > 0; index++) {
    const next = new Map<number, { readonly cost: number; readonly path: ReadonlyArray<number> }>();
    let anywhere: { readonly cost: number; readonly path: ReadonlyArray<number> } | null = null;
    let within: { readonly cost: number; readonly path: ReadonlyArray<number> } | null = null;

    for (let place = 1; place < letters.length; place++) {
      const before = costs.get(place - 1);

      if (isStart.has(place) || !LETTER.test(letters.charAt(place))) {
        within = null;
      }

      if (letters.charAt(place) === word.charAt(index)) {
        const ways = [
          before === undefined ? null : before,
          within === null ? null : { cost: within.cost + 1, path: within.path },
          anywhere === null || !isStart.has(place) ? null : { cost: anywhere.cost + 1, path: anywhere.path },
        ].filter(way => way !== null);
        const best = ways.reduce<{ readonly cost: number; readonly path: ReadonlyArray<number> } | null>((least, way) => least === null || way.cost < least.cost ? way : least, null);

        if (best !== null) {
          next.set(place, { cost: best.cost, path: [...best.path, place] });
        }
      }

      if (before !== undefined) {
        within = within === null || before.cost < within.cost ? before : within;
        anywhere = anywhere === null || before.cost < anywhere.cost ? before : anywhere;
      }
    }

    costs = next;
  }

  const [best] = Array.from(costs.values()).sort((first, second) => first.cost - second.cost);

  return best === undefined || best.cost > word.length / 2 ? null : best.path;
}

/**
 * @description
 * Check if two words are the same but for one slip of a finger: a letter too many, one too few, another one in its place,
 * or two that changed places
 *
 * @param first - A word
 * @param second - Another word
 * @returns True if they are, false otherwise
 */
export function isSlip(first: string, second: string): boolean {
  const [short, long] = first.length <= second.length ? [first, second] : [second, first];

  if (long.length - short.length > 1) {
    return false;
  }

  let start = 0;

  while (start < short.length && short.charAt(start) === long.charAt(start)) {
    start++;
  }

  if (short.length < long.length) {
    return short.slice(start) === long.slice(start + 1);
  }

  return short.slice(start + 1) === long.slice(start + 1)
    || (short.charAt(start) === long.charAt(start + 1) && short.charAt(start + 1) === long.charAt(start) && short.slice(start + 2) === long.slice(start + 2));
}

/**
 * @description
 * How a word was found in a text: how well it answers, and where its letters are, which is only told when it is asked for
 */
interface IWordMatch {

  /**
   * @description
   * How well the word answers, from 0 for not at all to 100 for the very word
   */
  readonly score: number;

  /**
   * @description
   * Tell where the letters it answers with are
   *
   * @returns The place of each
   */
  readonly places: () => ReadonlyArray<number>;
}

/**
 * @description
 * What a word comes to that is not found
 */
const NO_MATCH: IWordMatch = { score: 0, places: () => [] };

/**
 * @description
 * Make the match of a word whose letters stand one after the other
 *
 * @param score - How well it answers
 * @param start - Where the first letter is
 * @param length - How many there are
 * @returns The match
 */
function toMatch(score: number, start: number, length: number): IWordMatch {
  return { score, places: () => Array.from({ length }, (_, index) => start + index) };
}

/**
 * @description
 * Find a word in a text with letters left out of it, or with a slip of a finger in it. A number is what it is: another one is none of it.
 *
 * @param word - The word, folded
 * @param text - The text
 * @returns How well it answers
 */
function matchLeniently(word: string, text: IFoldedText): IWordMatch {
  const { letters, starts } = text;
  const isNumber = /^\d+$/.test(word);
  const sparse = isNumber ? null : findSparse(word, text);

  if (sparse !== null) {
    const [start = 0] = sparse;
    const end = findWordEnd(text, start);
    const isWhole = sparse.at(-1) === end - 1;
    const left = Array.from({ length: end - start }, (_, index) => start + index).filter(place => !sparse.includes(place)).map(place => letters.charAt(place)).join("");

    return { score: isWhole && VOWELS.test(left) ? SCORES.vowels : SCORES.sparse, places: () => sparse };
  }

  if (isNumber || word.length < 4) {
    return NO_MATCH;
  }

  for (const start of starts) {
    const end = findWordEnd(text, start);

    // The word may be typed whole or only begun, with the slip in either.
    for (const length of [end - start, word.length - 1, word.length, word.length + 1]) {
      if (length > 2 && start + length <= end && isSlip(word, letters.slice(start, start + length))) {
        return toMatch(SCORES.slip, start, length);
      }
    }
  }

  return NO_MATCH;
}

/**
 * @description
 * Find a word in a text that has it written apart, from the start of one of its words
 *
 * @param word - The word, folded
 * @param text - The text
 * @returns The place of each letter of the word, or null when the text does not have it so
 */
function findJoined(word: string, text: IFoldedText): ReadonlyArray<number> | null {
  const { joined, letters, starts } = text;

  if (!joined.includes(word)) {
    return null;
  }

  const places = Array.from({ length: letters.length }, (_, index) => index).filter(index => isLetter(letters.charAt(index)));

  for (let from = joined.indexOf(word); from !== -1; from = joined.indexOf(word, from + 1)) {
    if (starts.includes(places[from] ?? -1)) {
      return places.slice(from, from + word.length);
    }
  }

  return null;
}

/**
 * @description
 * Tell how well a word answers to a text. It is asked for each of thousands of names with every letter that is typed:
 * what does not hold the word is told at once.
 *
 * @param word - The word, folded
 * @param text - The text
 * @param isLenient - Whether letters may be left out and a finger may slip
 * @returns How well it answers
 */
function matchWord(word: string, text: IFoldedText, isLenient: boolean): IWordMatch {
  const { letters, starts, initials } = text;
  const first = letters.indexOf(word);

  if (first === -1) {
    const initial = word.length < 2 ? -1 : initials.indexOf(word);

    const joined = word.length < 3 ? null : findJoined(word, text);

    if (joined !== null) {
      return { score: SCORES.joined, places: () => joined };
    }

    if (initial !== -1) {
      return { score: SCORES.initials, places: () => starts.slice(initial, initial + word.length) };
    }

    return isLenient && word.length > 2 ? matchLeniently(word, text) : NO_MATCH;
  }

  let best = 0;
  let place = 0;

  for (const start of starts) {
    if (start >= first && letters.startsWith(word, start)) {
      const length = findWordEnd(text, start) - start;
      const score = length === word.length ? SCORES.word : SCORES.start + 12 * Math.min(1, word.length / Math.max(1, length));

      if (score > best) {
        best = score;
        place = start;
      }
    }
  }

  if (best > 0) {
    return toMatch(best, place, word.length);
  }

  return word.length > 1 ? toMatch(SCORES.part, first, word.length) : NO_MATCH;
}

/**
 * @description
 * Tell how well a word answers to something that can be searched for: to its title, to another of its names, or to where it belongs
 *
 * @param sought - The word
 * @param subject - What can be searched for
 * @param isLenient - Whether letters may be left out and a finger may slip
 * @returns How well, from 0 for not at all
 */
function scoreWord(sought: ISearchWord, subject: ISearchable, isLenient: boolean): number {
  const { letters: word, mask } = sought;
  const missing = mask & ~subject.mask;

  // A finger slips to a letter that may be nowhere in the text, and to one at most.
  if (missing !== 0 && (!isLenient || word.length < 4 || (missing & (missing - 1)) !== 0)) {
    return 0;
  }

  let best = matchWord(word, subject.title, isLenient).score;

  if (best === 0 && subject.place !== null) {
    best = matchWord(word, subject.place, false).score * SHARES.place;
  }

  for (const other of best === SCORES.word ? [] : subject.words) {
    best = Math.max(best, matchWord(word, other, isLenient && other.letters.length < NAME_LENGTH).score * SHARES.words);
  }

  return best;
}

/**
 * @description
 * Check if a word that is searched for says nothing of what is looked for
 *
 * @param forms - The word, with the other way it is written
 * @returns True if it does not, false otherwise
 */
function isFiller(forms: ReadonlyArray<ISearchWord>): boolean {
  return forms.some(form => MENU_FILLERS.has(form.letters));
}

/**
 * @description
 * Tell how well something answers to a search. Every word has to be found in it, in any order. A word that says nothing,
 * such as "the", is left out when it is not found.
 *
 * @param subject - What can be searched for
 * @param search - What is searched for
 * @param isLenient - Whether letters may be left out and a finger may slip
 * @returns How well, from 0 for not at all. The same search always gives the same for the same subject.
 */
export function scoreMatch(subject: ISearchable, search: ISearch, isLenient: boolean): number {
  let sum = 0;
  let count = 0;

  for (const forms of search.words) {
    // The word the editor writes in place of what was typed counts a little less than what was typed.
    const score = forms.reduce((best, form, index) => Math.max(best, scoreWord(form, subject, isLenient) * (index === 0 ? 1 : 0.95)), 0);

    if (score === 0) {
      if (isFiller(forms) && search.words.length > 1) {
        continue;
      }

      return 0;
    }

    sum += score;
    count++;
  }

  if (count === 0) {
    return 0;
  }

  const { title, words } = subject;
  const whole = title.letters === search.whole
    ? WHOLES.title
    : title.letters.startsWith(search.whole) ? WHOLES.start : words.some(other => other.letters === search.whole) ? WHOLES.words : 0;

  // Of two that answer as well, the one that says a good deal less besides is the closer one. A letter or two make no difference.
  return sum / count + whole - Math.floor(Math.min(title.letters.length, 60) / 15) / 2;
}

/**
 * @description
 * Tell how much of the name of something is typed, for what is typed after it to be taken as a value. Every word that is typed
 * has to be a word of one and the same name, or the start of one.
 *
 * @param names - The names it goes by
 * @param search - What is typed of its name
 * @returns How much of the name that is typed the most of, from 0 for none to 1 for all of it
 */
export function scoreNames(names: ReadonlyArray<string>, search: ISearch): number {
  if (search.words.length === 0) {
    return 0;
  }

  return Math.max(0, ...names.map((name) => {
    const words = foldText(name).letters.split(/[^\p{L}\p{N}]+/u).filter(word => word !== "");
    const typed = search.words.map(forms => forms.find(form => words.some(word => word.startsWith(form.letters)))?.letters ?? null);

    return typed.includes(null) ? 0 : Math.min(1, typed.join("").length / Math.max(1, words.join("").length));
  }));
}

/**
 * @description
 * Find the letters of a title that answer to a search, for them to be marked
 *
 * @param title - The title
 * @param search - What is searched for
 * @returns Each run of letters, from its first to the one after its last, in order
 */
export function findMarks(title: string, search: ISearch): Array<readonly [start: number, end: number]> {
  const text = foldText(title);
  const places = new Set(search.words.flatMap((forms) => {
    const [best] = forms.map(form => matchWord(form.letters, text, true)).sort((first, second) => second.score - first.score);

    return best?.places() ?? [];
  }));
  const marks: Array<[number, number]> = [];

  for (const place of Array.from(places).sort((first, second) => first - second)) {
    const last = marks.at(-1);

    if (last !== undefined && last[1] === place) {
      last[1]++;
    }
    else {
      marks.push([place, place + 1]);
    }
  }

  return marks;
}

/**
 * @description
 * Tell how alike two words are by the pairs of letters they share, from 0 to 1
 *
 * @param first - A word
 * @param second - Another word
 * @returns How alike they are
 */
function compareWords(first: string, second: string): number {
  const pairs = (word: string): Array<string> => Array.from({ length: Math.max(0, word.length - 1) }, (_, index) => word.slice(index, index + 2));
  const rest = pairs(second);
  const shared = pairs(first).filter((pair) => {
    const place = rest.indexOf(pair);

    if (place !== -1) {
      rest.splice(place, 1);
    }

    return place !== -1;
  }).length;

  return first.length + second.length < 4 ? 0 : 2 * shared / (first.length + second.length - 2);
}

/**
 * @description
 * Tell how near something comes to a search it does not answer to: by the words that are found in it,
 * and by how alike the others are to a word of its. A word of its title counts more than one of its other names.
 *
 * @param subject - What can be searched for
 * @param search - What is searched for
 * @returns How near it comes, from 0 to 1
 */
export function scoreNearness(subject: ISearchable, search: ISearch): number {
  const names = [subject.title, ...subject.words].flatMap(({ letters }, index) => {
    return letters.split(/[^\p{L}\p{N}]+/u).filter(name => name !== "").map(name => ({ name, share: index === 0 ? 0.9 : 0.9 * SHARES.words }));
  });
  const scores = search.words.filter(forms => !isFiller(forms)).map((forms) => {
    return Math.max(0, ...forms.flatMap(form => [scoreWord(form, subject, true) / 100, ...names.map(({ name, share }) => share * compareWords(form.letters, name))]));
  });

  return scores.length === 0 ? 0 : scores.reduce((sum, score) => sum + score, 0) / scores.length;
}
