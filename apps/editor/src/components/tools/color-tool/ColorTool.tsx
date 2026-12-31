import type { TNullable } from "@eoussama/core";
import type { ComponentType, JSX } from "react";

import { createElement, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { SAMPLE_PART } from "../../../core/consts/part.const.ts";
import { EStageTool } from "../../../core/enums/stage-tool.enum.ts";
import { useToolStore } from "../../../state/tool.state.ts";



/**
 * @description
 * The place of the magnifier of the color picker, which is there while that is taken up. The magnifier is not loaded with the editor:
 * it is asked for as the tool is taken up where it is not there by then, and shows as it arrives.
 *
 * @returns The rendered magnifier, or null while the tool is not taken up
 */
function ColorTool(): TNullable<JSX.Element> {
  const isOn = useToolStore(state => state.tool === EStageTool.COLOR);
  const [lens, setLens] = useState<TNullable<ComponentType>>(() => SAMPLE_PART.get()?.default ?? null);

  useEffect(() => {
    // It is there before the keys that waited for it are pressed.
    // eslint-disable-next-line react/dom-no-flush-sync
    void SAMPLE_PART.arrival.then(part => flushSync(() => setLens(() => part.default)));
  }, []);

  return isOn && lens !== null ? createElement(lens) : null;
}

export default ColorTool;
