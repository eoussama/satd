/**
 * @description
 * Pick from a list of numbers as many as can be picked for them to go up, each one larger than the one before it.
 * It is the longest increasing subsequence, found by keeping for each length the smallest number a pick of that length ends in.
 *
 * @param numbers - The numbers, where one below zero is never picked
 * @returns The place in the list of each number that is picked, in order
 */
export function pickIncreasing(numbers: Int32Array): Array<number> {
  // The place of the number a pick ends in, by the length of the pick less one, and the place of the one before each.
  const ends: Array<number> = [];
  const before = new Int32Array(numbers.length).fill(-1);
  const picked: Array<number> = [];

  for (const [place, number] of numbers.entries()) {
    if (number < 0) {
      continue;
    }

    let from = 0;
    let to = ends.length;

    while (from < to) {
      const middle = (from + to) >> 1;

      if ((numbers[ends[middle] ?? 0] ?? 0) < number) {
        from = middle + 1;
      }
      else {
        to = middle;
      }
    }

    before[place] = ends[from - 1] ?? -1;
    ends[from] = place;
  }

  for (let place = ends.at(-1) ?? -1; place !== -1; place = before[place] ?? -1) {
    picked.push(place);
  }

  return picked.reverse();
}

/**
 * @description
 * Find which items of a list are items of the list before it, in the same order as there: the ones that need no look
 * once the list before was dealt with. An item is the same when it is the very same one, whatever another holds.
 * As many are matched as there can be, so that one item that is put elsewhere among thousands is the only one that is not.
 * The two lists are gone through from both ends first: an edit leaves most of a list where it was.
 *
 * @param before - The list as it was
 * @param after - The list as it is
 * @returns For each item of the list as it is, its place in the list as it was, or -1 when it is not matched. The places go up.
 */
export function matchItems<T>(before: ReadonlyArray<T>, after: ReadonlyArray<T>): Int32Array {
  const places = new Int32Array(after.length).fill(-1);
  let start = 0;
  let beforeEnd = before.length;
  let afterEnd = after.length;

  while (start < beforeEnd && start < afterEnd && before[start] === after[start]) {
    places[start] = start;
    start++;
  }

  while (beforeEnd > start && afterEnd > start && before[beforeEnd - 1] === after[afterEnd - 1]) {
    beforeEnd--;
    afterEnd--;
    places[afterEnd] = beforeEnd;
  }

  if (start === beforeEnd || start === afterEnd) {
    return places;
  }

  const known = new Map<T | undefined, number>();

  for (let place = start; place < beforeEnd; place++) {
    known.set(before[place], place);
  }

  const found = new Int32Array(afterEnd - start);

  for (let place = start; place < afterEnd; place++) {
    found[place - start] = known.get(after[place]) ?? -1;
  }

  for (const place of pickIncreasing(found)) {
    places[start + place] = found[place] ?? -1;
  }

  return places;
}

/**
 * @description
 * Tell for each item of a list which group of the list before it the item goes to: the group the item was in when it is
 * matched, the group of an item it takes the place of when it is not, and the group of the item before it when it takes
 * the place of none. So a group keeps what it had, and what is new goes where it was put.
 *
 * @param places - For each item of the list as it is, its place in the list as it was, or -1, as matchItems tells it
 * @param sizes - How many items each group of the list as it was has, in order
 * @returns The number of the group of each item, which never goes down
 */
export function assignGroups(places: Int32Array, sizes: ReadonlyArray<number>): Int32Array {
  const groups = new Int32Array(places.length);
  const next = new Int32Array(places.length);
  const total = sizes.reduce((sum, size) => sum + size, 0);
  let following = total;
  let place = 0;
  let group = 0;
  let end = sizes[0] ?? 0;

  // The next item of the list as it was that is matched, from each item on.
  for (let index = places.length - 1; index >= 0; index--) {
    next[index] = following;
    following = (places[index] ?? -1) === -1 ? following : places[index] ?? following;
  }

  const enter = (at: number): void => {
    while (at >= end && group < sizes.length - 1) {
      group++;
      end += sizes[group] ?? 0;
    }
  };

  for (const [index, matched] of places.entries()) {
    if (matched !== -1) {
      enter(matched);
      place = matched + 1;
    }
    else if (place < (next[index] ?? total)) {
      enter(place);
      place++;
    }

    groups[index] = group;
  }

  return groups;
}

/**
 * @description
 * Cut a list into parts that weigh about the same
 *
 * @param weights - How much each item weighs
 * @param weight - How much a part is to weigh. A part is closed by the item that takes it there, and what is left over
 * at the end goes with the part before it when it weighs less than half of that.
 * @returns Where each part ends, the last one at the end of the list, or none for an empty list
 */
export function cutByWeight(weights: ReadonlyArray<number>, weight: number): Array<number> {
  const ends: Array<number> = [];
  let carried = 0;

  for (const [index, own] of weights.entries()) {
    carried += own;

    if (carried >= weight) {
      ends.push(index + 1);
      carried = 0;
    }
  }

  if (weights.length > (ends.at(-1) ?? 0)) {
    if (carried < weight / 2) {
      ends.pop();
    }

    ends.push(weights.length);
  }

  return ends;
}
