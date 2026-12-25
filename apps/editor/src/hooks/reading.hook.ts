import type { IReading } from "../core/types/reading.type.ts";

import { useEffect, useState } from "react";

import { READING_DELAY } from "../core/consts/import.const.ts";
import { readScript } from "../core/import/reading.helper.ts";



/**
 * @description
 * Read the TextDraws of some code, and read it again a moment after it changes. A long script takes a while to read,
 * which is not to be felt with each letter that is typed.
 *
 * @param source - The code
 * @returns What was read last, which says what code it was read of
 */
export function useReading(source: string): IReading {
  const [reading, setReading] = useState(() => readScript(source));

  useEffect(() => {
    if (reading.source === source) {
      return;
    }

    const timer = setTimeout(() => setReading(readScript(source)), READING_DELAY);

    return () => clearTimeout(timer);
  }, [source, reading]);

  return reading;
}
