import { describe, expect, it } from "vitest";

import { EModelFileErrorCode } from "../../src/enums/model-file-error-code.enum.ts";
import { ModelFileError } from "../../src/errors/model-file.error.ts";
import { cutCollisionFile, parseCollisionFile } from "../../src/helpers/collision.helper.ts";
import { join, toText } from "../builders/bytes.builder.ts";
import { buildCollision } from "../builders/collision.builder.ts";



/**
 * @description
 * What the reader gives for a collision model that is built from nothing
 */
const CRATE = {
  format: "COL3",
  name: "crate",
  modelId: 0,
  min: { x: -0.5, y: -0.5, z: -0.5 },
  max: { x: 0.5, y: 0.5, z: 0.5 },
  center: { x: 0, y: 0, z: 0 },
  radius: 1,
};

describe("parseCollisionFile", () => {
  it("should read the name, the model number, the box and the sphere of a collision model", () => {
    const bytes = buildCollision({ name: "barrel", modelId: 1225, min: [-1, -2, -0.5], max: [1.5, 2, 0.75], center: [0.25, 0, 0.125], radius: 2.5 });

    expect(parseCollisionFile(bytes)).toEqual([null, [{
      format: "COL3",
      name: "barrel",
      modelId: 1225,
      min: { x: -1, y: -2, z: -0.5 },
      max: { x: 1.5, y: 2, z: 0.75 },
      center: { x: 0.25, y: 0, z: 0.125 },
      radius: 2.5,
    }]]);
  });

  it("should read the three forms of San Andreas alike", () => {
    for (const tag of ["COL2", "COL3", "COL4"]) {
      expect(parseCollisionFile(buildCollision({ tag }))).toEqual([null, [{ ...CRATE, format: tag }]]);
    }
  });

  it("should read the bounds of the form of the earlier games in their own order: radius, center, then the box", () => {
    const bytes = buildCollision({ tag: "COLL", min: [-1, -2, -3], max: [4, 5, 6], center: [0.5, 0.25, 0.125], radius: 8 });

    expect(parseCollisionFile(bytes)).toEqual([null, [{
      format: "COLL",
      name: "crate",
      modelId: 0,
      min: { x: -1, y: -2, z: -3 },
      max: { x: 4, y: 5, z: 6 },
      center: { x: 0.5, y: 0.25, z: 0.125 },
      radius: 8,
    }]]);
  });

  it("should read every collision model of a file, stepping over what follows the bounds of each by its length", () => {
    const bytes = join(
      buildCollision({ name: "a", rest: [1, 2, 3, 4, 5] }),
      buildCollision({ name: "b", tag: "COL2", rest: new Uint8Array(300).fill(0x43) }),
      buildCollision({ name: "c", modelId: 65535 }),
    );
    const [error, models] = parseCollisionFile(bytes);

    expect(error).toBeNull();
    expect(models?.map(model => [model.name, model.format, model.modelId])).toEqual([["a", "COL3", 0], ["b", "COL2", 0], ["c", "COL3", 65535]]);
  });

  it("should end a name at its first zero byte, or after 22 bytes", () => {
    const leftover = buildCollision({ name: join(toText("samp"), [0], toText("junk")) });
    const full = buildCollision({ name: toText("abcdefghijklmnopqrstuv"), modelId: 0x4141 });

    expect(parseCollisionFile(leftover)[1]?.[0]?.name).toBe("samp");
    expect(parseCollisionFile(full)[1]?.[0]?.name).toBe("abcdefghijklmnopqrstuv");
  });

  it("should read a collision model whose length runs past the end of the file, as long as its bounds are there", () => {
    const bytes = buildCollision({ name: "tree", rest: [1, 2, 3, 4], length: 72 });
    const [error, models] = parseCollisionFile(bytes);

    expect(error).toBeNull();
    expect(models).toEqual([{ ...CRATE, name: "tree" }]);
  });

  it("should stop at the first thing that does not start with the tag of a collision model", () => {
    const bytes = join(buildCollision({ name: "a" }), buildCollision({ name: "b", tag: "COL5" }), buildCollision({ name: "c" }));

    expect(parseCollisionFile(bytes)[1]?.map(model => model.name)).toEqual(["a"]);
  });

  it("should give no collision models for a file that holds none", () => {
    expect(parseCollisionFile(new Uint8Array(0))).toEqual([null, []]);
    expect(parseCollisionFile(new Uint8Array(4096))).toEqual([null, []]);
    expect(parseCollisionFile(Uint8Array.from(toText("col3 is not a tag in small letters")))).toEqual([null, []]);
  });

  it("should not look at what is left of a file once 8 bytes or fewer remain", () => {
    const bytes = join(buildCollision({ name: "a" }), toText("COL3"), [200, 0, 0, 0]);

    expect(parseCollisionFile(bytes)).toEqual([null, [{ ...CRATE, name: "a" }]]);
    expect(parseCollisionFile(Uint8Array.from(toText("COL3\u0040\u0000\u0000\u0000")))).toEqual([null, []]);
  });

  it("should read from bytes that are a view on a longer buffer", () => {
    const bytes = join([9, 9, 9], buildCollision({ name: "a", radius: 0.25 })).subarray(3);

    expect(parseCollisionFile(bytes)).toEqual([null, [{ ...CRATE, name: "a", radius: 0.25 }]]);
  });

  it("should return an error when the file ends inside the bounds of a collision model", () => {
    const bytes = join(buildCollision({ name: "a" }), buildCollision({ name: "b" }));

    for (const length of [81, 100, 143]) {
      const [error, models] = parseCollisionFile(bytes.subarray(0, length));

      expect(error).toBeInstanceOf(ModelFileError);
      expect(error?.code).toBe(EModelFileErrorCode.TRUNCATED);
      expect(error?.offset).toBe(72);
      expect(error?.message).toBe(`The bounds of a collision model take 72 bytes, and ${length - 72} are there, at byte 72`);
      expect(models).toBeNull();
    }
  });

  it("should return an error for a collision model that says it is shorter than its bounds", () => {
    for (const length of [0, 24, 63]) {
      const [error, models] = parseCollisionFile(buildCollision({ length }));

      expect(error?.code).toBe(EModelFileErrorCode.TRUNCATED);
      expect(error?.message).toBe(`The bounds of a collision model take 72 bytes, and ${length + 8} are there, at byte 0`);
      expect(models).toBeNull();
    }
  });

  it("should change nothing of the bytes it is given", () => {
    const bytes = buildCollision({ rest: [1, 2, 3] });
    const copy = bytes.slice();

    parseCollisionFile(bytes);

    expect(bytes).toEqual(copy);
  });
});

describe("cutCollisionFile", () => {
  it("should keep the 72 bytes each collision model starts with, and nothing of what follows them", () => {
    const [, cut] = cutCollisionFile(join(buildCollision({ name: "a", rest: Array.from<number>({ length: 500 }).fill(7) }), buildCollision({ name: "b" })));

    expect(cut).toEqual(join(buildCollision({ name: "a" }), buildCollision({ name: "b" })));
  });

  it("should give a file that reads the same bounds, in every form", () => {
    const file = join(...["COLL", "COL2", "COL3", "COL4"].map((tag, index) => buildCollision({ tag, name: `m${index}`, modelId: index, center: [index, 2, 3], radius: 4 + index, rest: Array.from<number>({ length: index * 9 }).fill(index) })));
    const [, cut] = cutCollisionFile(file);

    expect(parseCollisionFile(cut ?? new Uint8Array(0))).toEqual(parseCollisionFile(file));
    expect(cut).toHaveLength(4 * 72);
  });

  it("should leave out what follows the last collision model, such as the filling of an archive", () => {
    expect(cutCollisionFile(join(buildCollision(), new Uint8Array(100)))).toEqual([null, buildCollision()]);
    expect(cutCollisionFile(new Uint8Array(2048))).toEqual([null, new Uint8Array(0)]);
  });

  it("should give nothing but the error for a file that ends inside the bounds of a collision model", () => {
    const [error, cut] = cutCollisionFile(join(buildCollision(), buildCollision().subarray(0, 40)));

    expect(error?.code).toBe(EModelFileErrorCode.TRUNCATED);
    expect(cut).toBeNull();
  });

  it("should give bytes of its own, and change nothing of the ones it is given", () => {
    const bytes = buildCollision({ rest: [1, 2, 3] });
    const copy = bytes.slice();

    cutCollisionFile(bytes)[1]?.fill(9);

    expect(bytes).toEqual(copy);
  });
});
