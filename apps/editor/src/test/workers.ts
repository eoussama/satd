import type { TNullable } from "@eoussama/core";

import { deferred } from "@eoussama/core";



/**
 * @description
 * A stand-in for a service worker as a page sees one: where it is in its life, and what it was told
 */
export class FakeWorker extends EventTarget {
  /**
   * @description
   * Where the worker is in its life
   */
  state: ServiceWorkerState = "installing";

  /**
   * @description
   * What the page told the worker so far
   */
  readonly messages: Array<unknown> = [];

  /**
   * @description
   * Tell the worker something
   *
   * @param message - What to tell it
   */
  postMessage(message: unknown): void {
    this.messages.push(message);
  }

  /**
   * @description
   * Move the worker on in its life, and tell whoever listens
   *
   * @param state - Where it is now
   */
  become(state: ServiceWorkerState): void {
    this.state = state;
    this.dispatchEvent(new Event("statechange"));
  }
}

/**
 * @description
 * A stand-in for the registration of a service worker: the workers it holds at each stage, and the way a test moves them on
 */
export class FakeRegistration extends EventTarget {
  /**
   * @description
   * The worker that is being installed, or null when none is
   */
  installing: TNullable<FakeWorker> = null;

  /**
   * @description
   * The worker that is installed and waits for its turn, or null when none does
   */
  waiting: TNullable<FakeWorker> = null;

  /**
   * @description
   * The worker that serves the pages, or null before the first one does
   */
  active: TNullable<FakeWorker> = null;

  /**
   * @description
   * How many times the page had a new version looked for
   */
  updates = 0;

  /**
   * @description
   * Whether looking for a new version fails, as it does with no network
   */
  unreachable = false;

  /**
   * @description
   * Tells the container that a worker came to serve the pages
   */
  readonly #onActive: (worker: FakeWorker) => void;

  /**
   * @description
   * Create a registration that holds no worker yet
   *
   * @param onActive - Told of each worker that comes to serve the pages
   */
  constructor(onActive: (worker: FakeWorker) => void) {
    super();
    this.#onActive = onActive;
  }

  /**
   * @description
   * Look for a new version, as the page asks. A test says what is found by having a worker begin.
   *
   * @returns A promise that settles once the server was asked, or rejects when it could not be
   */
  async update(): Promise<void> {
    this.updates++;

    if (this.unreachable) {
      throw new TypeError("Failed to update a ServiceWorker: an unknown error occurred when fetching the script.");
    }
  }

  /**
   * @description
   * Have a new worker begin to be installed, as when the browser finds one
   *
   * @returns The worker
   */
  begin(): FakeWorker {
    const worker = new FakeWorker();

    this.installing = worker;
    this.dispatchEvent(new Event("updatefound"));

    return worker;
  }

  /**
   * @description
   * Have the worker that is being installed fail, as when a file it keeps could not be fetched
   */
  fail(): void {
    const worker = this.installing;

    this.installing = null;
    worker?.become("redundant");
  }

  /**
   * @description
   * Have the worker that is being installed be installed, from when on it waits
   */
  finish(): void {
    this.waiting = this.installing;
    this.installing = null;
    this.waiting?.become("installed");
  }

  /**
   * @description
   * Have the worker that waits take over: it serves the pages, and the one that did is no more
   */
  activate(): void {
    const [previous, worker] = [this.active, this.waiting];

    if (worker === null) {
      return;
    }

    this.active = worker;
    this.waiting = null;
    this.#onActive(worker);
    worker.become("activated");
    previous?.become("redundant");
  }
}

/**
 * @description
 * A stand-in for `navigator.serviceWorker`, which the test environment does not have. It registers nothing,
 * and hands back one registration whose workers a test moves through their lives the way a browser does.
 * A test can make it refuse to register.
 */
export class FakeContainer extends EventTarget {
  /**
   * @description
   * The worker that serves this page, or null while none does
   */
  controller: TNullable<FakeWorker> = null;

  /**
   * @description
   * The registration every call to register hands back
   */
  readonly registration: FakeRegistration;

  /**
   * @description
   * The addresses the page asked to register a worker from, in order
   */
  readonly registered: Array<string> = [];

  /**
   * @description
   * The error registering fails with, or null while it works
   */
  refused: TNullable<Error> = null;

  /**
   * @description
   * Whether registering hands back nothing, as it does where a test runner blocks service workers
   */
  blocked = false;

  /**
   * @description
   * What settles once a worker serves the pages
   */
  readonly #ready = deferred<FakeRegistration>();

  /**
   * @description
   * Create a container no worker serves the page of yet
   */
  constructor() {
    super();

    this.registration = new FakeRegistration((worker) => {
      this.controller = worker;
      this.#ready.resolve(this.registration);
      this.dispatchEvent(new Event("controllerchange"));
    });
  }

  /**
   * @description
   * A promise that settles with the registration once a worker serves the pages
   *
   * @returns The promise
   */
  get ready(): Promise<FakeRegistration> {
    return this.#ready.promise;
  }

  /**
   * @description
   * Register the worker at an address
   *
   * @param url - The address of the worker
   * @returns A promise that settles with the registration, or rejects when registering is refused
   */
  async register(url: string): Promise<FakeRegistration | undefined> {
    this.registered.push(url);

    if (this.refused !== null) {
      throw this.refused;
    }

    return this.blocked ? undefined : this.registration;
  }

  /**
   * @description
   * Start from a page a worker already serves, as on every visit after the first
   *
   * @returns The worker
   */
  serve(): FakeWorker {
    this.registration.begin();
    this.registration.finish();
    this.registration.activate();

    return this.registration.active as FakeWorker;
  }

  /**
   * @description
   * Have the worker tell the page something
   *
   * @param data - What it tells
   */
  tell(data: unknown): void {
    this.dispatchEvent(new MessageEvent("message", { data }));
  }
}
