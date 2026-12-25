import type { ClassValue } from "clsx";

import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";



/**
 * @description
 * Join class names, letting a later Tailwind class win over an earlier one that sets the same thing
 *
 * @param inputs - The class names, some of them given only when a condition holds
 * @returns The class names as one string
 */
export function cn(...inputs: Array<ClassValue>): string {
  return twMerge(clsx(inputs));
}
