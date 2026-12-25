import type { TNullable } from "@eoussama/core";

import type { ISheetToken } from "../../src/types/token.type.ts";

import { describe, expect, it } from "vitest";

import { evaluateSheetArithmetic } from "../../src/helpers/arithmetic.helper.ts";
import { tokenizeSheet } from "../../src/helpers/token.helper.ts";



/**
 * @description
 * What the variables of the tests hold. One of them holds no number.
 */
const VARIABLES: Readonly<Record<string, TNullable<number>>> = { $top: 150, $row: 18, $zero: 0, $none: null };

/**
 * @description
 * Work arithmetic out from its text
 *
 * @param source - The arithmetic as written
 * @returns The number it gives, and what is wrong with it as codes and the characters they lie on
 */
function compute(source: string): readonly [value: TNullable<number>, problems: Array<string>] {
  const { tokens } = tokenizeSheet(source);
  const resolve = (variable: ISheetToken) => VARIABLES[source.slice(variable.start, variable.end)] ?? null;
  const { problems, value } = evaluateSheetArithmetic(source, tokens, resolve);

  return [value, problems.map(problem => `${problem.code}:${source.slice(problem.offset, problem.offset + problem.length)}`)];
}

describe("evaluateSheetArithmetic", () => {
  it("should work out a number in parentheses", () => {
    expect(compute("(5)")).toEqual([5, []]);
    expect(compute("(0.5)")).toEqual([0.5, []]);
  });

  it("should add, subtract, multiply and divide", () => {
    expect(compute("(150 + 18)")).toEqual([168, []]);
    expect(compute("(8 - 4)")).toEqual([4, []]);
    expect(compute("(18 * 2)")).toEqual([36, []]);
    expect(compute("(5 / 2)")).toEqual([2.5, []]);
  });

  it("should multiply and divide before it adds and subtracts", () => {
    expect(compute("(150 + 18 * 2)")).toEqual([186, []]);
    expect(compute("(10 - 6 / 3)")).toEqual([8, []]);
  });

  it("should work each kind of operator from left to right", () => {
    expect(compute("(10 - 4 - 3)")).toEqual([3, []]);
    expect(compute("(100 / 10 / 5)")).toEqual([2, []]);
    expect(compute("(2 * 3 / 4 * 2)")).toEqual([3, []]);
  });

  it("should work parentheses out first", () => {
    expect(compute("((150 + 18) * 2)")).toEqual([336, []]);
    expect(compute("(2 * (3 + (4 - 1)))")).toEqual([12, []]);
  });

  it("should take signs in front of a number, of a variable and of parentheses", () => {
    expect(compute("(-5)")).toEqual([-5, []]);
    expect(compute("(+5)")).toEqual([5, []]);
    expect(compute("(3 - -2)")).toEqual([5, []]);
    expect(compute("(-(2 + 3))")).toEqual([-5, []]);
    expect(compute("(-$row)")).toEqual([-18, []]);
  });

  it("should take any count of signs", () => {
    expect(compute("(- - - 5)")).toEqual([-5, []]);
    expect(compute(`(${"-".repeat(100000)}5)`)).toEqual([5, []]);
  });

  it("should take a sign in front of the whole, outside the parentheses", () => {
    expect(compute("-(2 + 3)")).toEqual([-5, []]);
    expect(compute("-$top")).toEqual([-150, []]);
    expect(compute("+$top")).toEqual([150, []]);
  });

  it("should take the number a variable holds", () => {
    expect(compute("($top + $row * 2)")).toEqual([186, []]);
  });

  it("should give nothing when a variable holds no number, and leave it to whoever resolves it to tell why", () => {
    expect(compute("($none + 1)")).toEqual([null, []]);
    expect(compute("(1 + $none)")).toEqual([null, []]);
    expect(compute("(2 * (1 + $none))")).toEqual([null, []]);
  });

  it("should compute in double precision, as JavaScript does", () => {
    expect(compute("(0.1 + 0.2)")).toEqual([0.1 + 0.2, []]);
    expect(compute("(200.5 + 9.8)")).toEqual([200.5 + 9.8, []]);
    expect(compute("(1 / 3)")).toEqual([1 / 3, []]);
  });

  it("should give a number that is not finite for a division by zero, which is for whoever takes it to tell", () => {
    expect(compute("(1.2 / 0)")).toEqual([Number.POSITIVE_INFINITY, []]);
    expect(compute("(-1 / $zero)")).toEqual([Number.NEGATIVE_INFINITY, []]);
    expect(compute("(0 / 0)")[0]).toBeNaN();
  });

  it("should tell what stands where a number should", () => {
    expect(compute("(1 + )")).toEqual([null, ["invalid-expression:)"]]);
    expect(compute("()")).toEqual([null, ["invalid-expression:)"]]);
    expect(compute("(2 * red)")).toEqual([null, ["invalid-expression:red"]]);
    expect(compute("(* 2)")).toEqual([null, ["invalid-expression:*"]]);
    expect(compute("(\"a\" + 1)")).toEqual([null, ["invalid-expression:\"a\""]]);
    expect(compute("(#fff)")).toEqual([null, ["invalid-expression:#fff"]]);
  });

  it("should tell two numbers with no operator between them", () => {
    expect(compute("(1 2)")).toEqual([null, ["invalid-expression:2"]]);
    expect(compute("(1, 2)")).toEqual([null, ["invalid-expression:,"]]);
  });

  it("should tell what stands after the closing parenthesis", () => {
    expect(compute("(1) 2")).toEqual([null, ["invalid-expression:2"]]);
  });

  it("should tell what is wrong once, however much follows", () => {
    expect(compute("(1 + + * / 2 3 4)")[1]).toHaveLength(1);
  });

  it("should say what should stand there", () => {
    const { tokens } = tokenizeSheet("(1 + )");
    const { problems } = evaluateSheetArithmetic("(1 + )", tokens, () => null);

    expect(problems[0]?.message).toBe("A number, a variable that holds one or parentheses should stand here.");
    expect(problems[0]?.line).toBe(1);
    expect(problems[0]?.column).toBe(6);
  });

  it("should work out a sum of 20,000 numbers", () => {
    expect(compute(`(${Array.from({ length: 20000 }).fill("1").join(" + ")})`)).toEqual([20000, []]);
  });

  it("should work out parentheses 32 deep", () => {
    expect(compute(`${"(".repeat(32)}7${")".repeat(32)}`)).toEqual([7, []]);
  });

  it("should give nothing for no pieces at all", () => {
    expect(evaluateSheetArithmetic("", [], () => null)).toEqual({ value: null, problems: [] });
  });
});
