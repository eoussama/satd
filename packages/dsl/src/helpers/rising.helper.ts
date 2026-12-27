/**
 * @description
 * Find the most of some places that go up, so that as few things as can be are moved for all of them to be in order
 *
 * @param places - The places, of which -1 is none
 * @returns The indexes of those that stay
 */
export function findRisingPlaces(places: ReadonlyArray<number>): Set<number> {
  const ends: Array<number> = [];
  const links: Array<number> = [];

  for (const [index, place] of places.entries()) {
    let [low, high] = [0, ends.length];

    while (low < high) {
      const middle = (low + high) >> 1;

      if ((places[ends[middle] ?? 0] ?? 0) < place) {
        low = middle + 1;
      }
      else {
        high = middle;
      }
    }

    links.push(low === 0 ? -1 : ends[low - 1] ?? -1);

    if (place !== -1) {
      ends[low] = index;
    }
  }

  const staying = new Set<number>();
  let last = ends.at(-1) ?? -1;

  while (last !== -1) {
    staying.add(last);
    last = links[last] ?? -1;
  }

  return staying;
}

/**
 * @description
 * Find what stays where it is when some things are put in another order, so that the others are moved around it.
 * Where it is known which were moved, the rest stay, though it may take fewer moves the other way around.
 *
 * @param places - The place each had before, in the new order, or -1 for one that is new
 * @param moved - The indexes of those that were moved, as far as that is known
 * @returns The indexes of those that stay
 */
export function findStayingPlaces(places: ReadonlyArray<number>, moved: ReadonlySet<number>): Set<number> {
  const staying = findRisingPlaces(places.map((place, index) => moved.has(index) ? -1 : place));
  const next = places.map(() => Number.POSITIVE_INFINITY);
  let last = -1;

  for (let index = places.length - 2; index >= 0; index--) {
    next[index] = staying.has(index + 1) ? places[index + 1] ?? 0 : next[index + 1] ?? 0;
  }

  // One that was moved and still stands between the same two stays as well.
  for (const [index, place] of places.entries()) {
    if (place > last && place < (next[index] ?? 0)) {
      staying.add(index);
    }

    last = staying.has(index) ? place : last;
  }

  return staying;
}
