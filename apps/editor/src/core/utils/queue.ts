/**
 * @description
 * Make a queue for what costs a lot, such as painting a picture, of which only so much is to go on at a time. What was asked for last is done next:
 * it is what somebody looks at who scrolls through a list, past what was asked for before.
 *
 * @param most - How many may go on at a time
 * @returns Does something as soon as its turn comes, and settles with what that gives
 */
export function createQueue(most: number): <T>(act: () => Promise<T>) => Promise<T> {
  const waiting: Array<() => void> = [];
  let free = most;

  return async (act) => {
    if (free > 0) {
      free -= 1;
    }
    else {
      await new Promise<void>(resolve => waiting.push(resolve));
    }

    try {
      return await act();
    }
    finally {
      const next = waiting.pop();

      // The turn goes on to the next one, and is only free where there is none.
      if (next === undefined) {
        free += 1;
      }
      else {
        next();
      }
    }
  };
}
