/*
 * What the editor shows is held by several stores, and going from one project to another changes nearly all of them, one after the other.
 * Whoever reads more than one would be told in between, with the document of the one project on the screen of the other,
 * and would lay out thousands of TextDraws for nothing. Here such a listener is told once, when all of it is there.
 */

/**
 * @description
 * Whether several stores are being changed as one
 */
let isChanging = false;

/**
 * @description
 * The listeners that are told once they all are
 */
const waiting = new Set<() => void>();

/**
 * @description
 * Change several stores as one: the listeners that listen with `onceChanged` are told after the last change, each once
 *
 * @param change - Changes the stores
 */
export function changeAtOnce(change: () => void): void {
  if (isChanging) {
    change();

    return;
  }

  isChanging = true;

  try {
    change();
  }
  finally {
    isChanging = false;

    const told = Array.from(waiting);

    waiting.clear();
    told.forEach(listener => listener());
  }
}

/**
 * @description
 * Make a listener of stores that is told once when several of them are changed as one, and at each change otherwise
 *
 * @param listener - The listener
 * @returns What to listen with
 */
export function onceChanged(listener: () => void): () => void {
  return () => {
    if (isChanging) {
      waiting.add(listener);
    }
    else {
      listener();
    }
  };
}
