import type { TNullable } from "@eoussama/core";

import { toError } from "@eoussama/core";



/**
 * @description
 * A request for a lock that is held or waits
 */
interface IFakeRequest {

  /**
   * @description
   * Give the lock to who asked
   */
  readonly give: () => void;

  /**
   * @description
   * Take the lock from who has it, or tell who waits that it will not come
   */
  readonly fail: (error: DOMException) => void;
}

/**
 * @description
 * A stand-in for the locks of the browser, which the test environment does not have, shared by the windows of a test.
 * It gives a lock to one at a time, lets the others wait or tells them that it is taken, and lets one take it from another.
 */
export class FakeLocks {
  /**
   * @description
   * Who holds each lock, and who waits for it after them, by the name of the lock
   */
  readonly #queues = new Map<string, Array<IFakeRequest>>();

  /**
   * @description
   * The error every request fails with, or null while the browser locks things
   */
  refused: TNullable<Error> = null;

  /**
   * @description
   * List the locks that are held
   *
   * @returns Their names
   */
  get held(): Array<string> {
    return Array.from(this.#queues).filter(([, queue]) => queue.length > 0).map(([name]) => name);
  }

  /**
   * @description
   * Tell which locks are held, the way a browser does
   *
   * @returns A promise that settles with the locks
   */
  async query(): Promise<LockManagerSnapshot> {
    return { held: this.held.map(name => ({ name })), pending: [] };
  }

  /**
   * @description
   * Ask for a lock, and do something while it is held
   *
   * @param name - The name of the lock
   * @param options - Whether not to wait for it, to take it, or how long to wait
   * @param work - What to do while it is held, with the lock or with null when it is taken
   * @returns A promise that settles once the work is done, or rejects when the lock was taken away or did not come in time
   */
  async request(name: string, options: LockOptions, work: (lock: TNullable<Lock>) => Promise<unknown>): Promise<unknown> {
    if (this.refused !== null) {
      throw this.refused;
    }

    const queue = this.#queues.get(name) ?? [];

    this.#queues.set(name, queue);

    if (options.ifAvailable === true && queue.length > 0) {
      return work(null);
    }

    if (options.steal === true) {
      queue.shift()?.fail(new DOMException("The lock was stolen.", "AbortError"));
    }

    return new Promise((resolve, reject) => {
      const request: IFakeRequest = {
        fail: reject,
        give: () => {
          void work({ name, mode: "exclusive" }).then((result) => {
            if (queue[0] === request) {
              queue.shift();
              queue[0]?.give();
            }

            resolve(result);
          });
        },
      };

      options.signal?.addEventListener("abort", () => {
        if (queue.includes(request) && queue[0] !== request) {
          queue.splice(queue.indexOf(request), 1);
          reject(toError(options.signal?.reason));
        }
      });

      if (options.steal === true) {
        queue.unshift(request);
      }
      else {
        queue.push(request);
      }

      if (queue[0] === request) {
        request.give();
      }
    });
  }

  /**
   * @description
   * Hold a lock as another window does
   *
   * @param name - The name of the lock
   * @param steal - Whether it takes the lock from the window that has it, which it does not unless given
   * @returns Lets go of it, as when that window is closed
   */
  holdElsewhere(name: string, steal: boolean = false): () => void {
    let release: () => void = () => {};

    void this.request(name, { steal }, async () => new Promise<void>((resolve) => {
      release = resolve;
    })).catch(() => {});

    return () => release();
  }
}
