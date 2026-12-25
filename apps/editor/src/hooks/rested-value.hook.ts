import { useEffect, useState } from "react";



/**
 * @description
 * Follow a value once it has stayed the same for a moment, for what takes too long to do again with each letter that is typed
 *
 * @param value - The value
 * @param delay - How long it has to stay the same, in milliseconds
 * @returns The value as it was when it last stayed the same for that long, which at first is the value itself
 */
export function useRestedValue<T>(value: T, delay: number): T {
  const [rested, setRested] = useState(() => value);

  useEffect(() => {
    if (rested === value) {
      return;
    }

    const timer = setTimeout(() => setRested(() => value), delay);

    return () => clearTimeout(timer);
  }, [value, rested, delay]);

  return rested;
}
