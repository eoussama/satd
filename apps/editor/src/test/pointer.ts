import type { ITextDraw } from "@satd/model";

import { createTextDraw, EFont } from "@satd/model";
import { vi } from "vitest";

import { addTextDraw } from "../core/document/document.helper.ts";
import { EViewOption } from "../core/enums/view-option.enum.ts";
import { trackDistances } from "../core/stage/distance.helper.ts";
import { trackHover } from "../core/stage/hover.helper.ts";
import { attachNavigation } from "../core/stage/navigation.helper.ts";
import { attachPointer } from "../core/tool/pointer.helper.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useViewStore } from "../state/view.state.ts";



/**
 * @description
 * What an event of the pointer says besides where it is
 */
export interface ITestPointerInit extends PointerEventInit {

  /**
   * @description
   * When it is, in milliseconds. It is when the test sends it unless given.
   */
  readonly time?: number;
}

/**
 * @description
 * A stage for the tests of what the pointer does on it, with everything that listens to it on the page
 */
export interface ITestStage {

  /**
   * @description
   * The element of the stage
   */
  readonly container: HTMLElement;

  /**
   * @description
   * Do something with a pointer over the stage
   *
   * @param type - What it does, such as "pointerdown"
   * @param x - Where it is, across the stage
   * @param y - Where it is, down the stage
   * @param init - What else the event says, such as the keys held or which pointer it is
   */
  readonly pointer: (type: string, x: number, y: number, init?: ITestPointerInit) => void;

  /**
   * @description
   * Press the main button and release it in the same place
   *
   * @param x - Where, across the stage
   * @param y - Where, down the stage
   * @param init - The keys held, and how many clicks there were in a row as the detail
   */
  readonly click: (x: number, y: number, init?: ITestPointerInit) => void;

  /**
   * @description
   * Press the main button, go elsewhere and release it there
   *
   * @param from - Where the button goes down
   * @param to - Where it is released
   * @param init - The keys held all the while
   */
  readonly drag: (from: readonly [x: number, y: number], to: readonly [x: number, y: number], init?: ITestPointerInit) => void;

  /**
   * @description
   * Take the stage off the page, with what listens to it
   */
  readonly dispose: () => void;
}

/**
 * @description
 * Press or release a key somewhere in the window, with the modifiers it stands for
 *
 * @param type - "keydown" or "keyup"
 * @param name - The key, as a browser names it, such as "Escape" or "Alt"
 * @param init - What else is held
 * @returns The event, to see whether the press was kept from the browser
 */
export function key(type: "keydown" | "keyup", name: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const isDown = type === "keydown";
  const held = { shiftKey: isDown && name === "Shift", altKey: isDown && name === "Alt", ctrlKey: isDown && name === "Control", metaKey: isDown && name === "Meta" };
  const event = new KeyboardEvent(type, { key: name, bubbles: true, cancelable: true, ...held, ...init });

  document.body.dispatchEvent(event);

  return event;
}

/**
 * @description
 * Put a stage on the page, 1000 by 800 pixels in the corner of the window, that looks at a screen of 640 by 448
 * from its corner at a zoom of 1 and has no rulers: a canvas unit is a pixel of the stage, and of the window.
 *
 * @returns The stage
 */
export function mountStage(): ITestStage {
  const container = document.body.appendChild(document.createElement("main"));

  container.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 800);
  container.setPointerCapture = vi.fn();
  useViewStore.setState({ screen: { width: 640, height: 448 }, camera: { x: 0, y: 0, zoom: 1 }, stage: { x: 0, y: 0, width: 1000, height: 800 } });

  if (useViewStore.getState().options.rulers) {
    useViewStore.getState().toggleOption(EViewOption.RULERS);
  }

  const stops = [attachNavigation(container), trackHover(), trackDistances(), attachPointer(container)];

  const pointer = (type: string, x: number, y: number, init: ITestPointerInit = {}): void => {
    const event = new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", button: 0, ...init });

    // What the test environment leaves out of an event is put back.
    for (const [name, value] of Object.entries({ clientX: x, clientY: y, detail: init.detail ?? 0, timeStamp: init.time ?? event.timeStamp })) {
      Object.defineProperty(event, name, { value, configurable: true });
    }

    container.dispatchEvent(event);
  };

  const click = (x: number, y: number, init: ITestPointerInit = {}): void => {
    pointer("pointermove", x, y, init);
    pointer("pointerdown", x, y, init);
    pointer("pointerup", x, y, init);
    pointer("click", x, y, { detail: 1, ...init });
  };

  return {
    container,
    pointer,
    click,

    drag(from: readonly [x: number, y: number], to: readonly [x: number, y: number], init: ITestPointerInit = {}): void {
      pointer("pointermove", from[0], from[1], init);
      pointer("pointerdown", from[0], from[1], init);
      pointer("pointermove", (from[0] + to[0]) / 2, (from[1] + to[1]) / 2, init);
      pointer("pointermove", to[0], to[1], init);
      pointer("pointerup", to[0], to[1], init);
      pointer("click", to[0], to[1], { detail: 1, ...init });
    },

    dispose(): void {
      stops.reverse().forEach(stop => stop());
      container.remove();
    },
  };
}

/**
 * @description
 * Add a sprite to the document, whose rectangle is its position and its text size
 *
 * @param id - The id of the sprite, which is its name too
 * @param x - Its left, in canvas units
 * @param y - Its top, in canvas units
 * @param width - Its width, 100 unless given
 * @param height - Its height, 100 unless given
 * @returns The sprite
 */
export function addSprite(id: string, x: number, y: number, width: number = 100, height: number = 100): ITextDraw {
  const sprite = createTextDraw({ id, name: id, font: EFont.SPRITE, text: "hud:radardisc", position: { x, y }, textSize: { x: width, y: height } });

  useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, sprite));

  return sprite;
}
