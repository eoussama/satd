/**
 * @description
 * Make a generator of numbers that looks random and gives the same numbers every time, so that a test that fails can be run again
 *
 * @param seed - What the numbers start from
 * @returns Gives the next number, from 0 up to and not including 1
 */
export function createRandom(seed: number): () => number {
  let state = seed;

  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;

    return state / 4294967296;
  };
}
