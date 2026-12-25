import type { TWindowNote } from "../core/types/window.type.ts";



/**
 * @description
 * The channels that are open, which stand for the windows of a test
 */
const channels = new Set<FakeChannel>();

/**
 * @description
 * A stand-in for the channel windows tell each other things through: what is said on one is heard on every other of its name,
 * a moment later, and not on itself
 */
export class FakeChannel extends EventTarget {
  /**
   * @description
   * What the channel is called
   */
  readonly name: string;

  /**
   * @description
   * Open a channel
   *
   * @param name - What it is called
   */
  constructor(name: string) {
    super();
    this.name = name;
    channels.add(this);
  }

  /**
   * @description
   * Say something to the others
   *
   * @param data - What to say, which has to be something a browser can copy
   */
  postMessage(data: unknown): void {
    const copy: unknown = structuredClone(data);

    queueMicrotask(() => channels.forEach((other) => {
      if (other !== this && other.name === this.name) {
        other.dispatchEvent(new MessageEvent("message", { data: copy }));
      }
    }));
  }

  /**
   * @description
   * Close the channel, which hears nothing from then on
   */
  close(): void {
    channels.delete(this);
  }
}

/**
 * @description
 * Another window of the editor, as this one knows it: something that says things and hears them
 */
export interface IOtherWindow {

  /**
   * @description
   * Everything it heard so far, in order
   */
  readonly heard: Array<TWindowNote>;

  /**
   * @description
   * Say something to this window
   */
  readonly say: (note: TWindowNote) => void;

  /**
   * @description
   * Close it
   */
  readonly close: () => void;
}

/**
 * @description
 * Open another window of the editor beside the one under test, which has FakeChannel for its channel
 *
 * @param name - What the channel the windows share is called
 * @param answer - What it says to what it hears, nothing unless given
 * @returns The other window
 */
export function openOtherWindow(name: string, answer: (note: TWindowNote) => TWindowNote | null = () => null): IOtherWindow {
  const channel = new FakeChannel(name);
  const heard: Array<TWindowNote> = [];

  channel.addEventListener("message", (event) => {
    const { data } = event as MessageEvent<TWindowNote>;
    const said = answer(data);

    heard.push(data);

    if (said !== null) {
      channel.postMessage(said);
    }
  });

  return { heard, say: note => channel.postMessage(note), close: () => channel.close() };
}
