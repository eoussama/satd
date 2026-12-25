import { describe, expect, it } from "vitest";

import { hashBytes } from "../../src/helpers/hash.helper.ts";



/**
 * @description
 * Turn text into bytes, one byte to a character
 *
 * @param text - The text, in characters up to 255
 * @returns The bytes of the text
 */
function toBytes(text: string): Uint8Array {
  return Uint8Array.from(text, character => character.charCodeAt(0));
}

describe("hashBytes", () => {
  it("should give the SHA-256 the standard gives for its own examples", () => {
    expect(hashBytes(toBytes(""))).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    expect(hashBytes(toBytes("abc"))).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(hashBytes(toBytes("abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq"))).toBe("248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1");
  });

  it("should hash a message that ends anywhere in a block, whose end then takes one block or two", () => {
    expect(hashBytes(toBytes("a".repeat(55)))).toBe("9f4390f8d30c2dd92ec9f095b65e2b9ae9b0a925a5258e241c9f1e910f734318");
    expect(hashBytes(toBytes("a".repeat(56)))).toBe("b35439a4ac6f0948b6d6f9e3c6af0f5f590ce20f1bde7090ef7970686ec6738a");
    expect(hashBytes(toBytes("a".repeat(63)))).toBe("7d3e74a05d7db15bce4ad9ec0658ea98e3f06eeecf16b4c6fff2da457ddc2f34");
    expect(hashBytes(toBytes("a".repeat(64)))).toBe("ffe054fe7ae0cb6dc65c3af9b61d5209f439851db43d0ba5997337df154668eb");
    expect(hashBytes(toBytes("a".repeat(65)))).toBe("635361c48bb9eab14198e76ea8ab7f1a41685d6ad62aa9146d301d4f17eb0ae0");
    expect(hashBytes(toBytes("a".repeat(119)))).toBe("31eba51c313a5c08226adf18d4a359cfdfd8d2e816b13f4af952f7ea6584dcfb");
    expect(hashBytes(toBytes("a".repeat(120)))).toBe("2f3d335432c70b580af0e8e1b3674a7c020d683aa5f73aaaedfdc55af904c21c");
  });

  it("should hash bytes of every value, over many blocks", () => {
    expect(hashBytes(Uint8Array.from({ length: 1000 }, (_, index) => (index * 7 + 3) % 256))).toBe("1e9bc38cbf860b9ec31918b065f9b52476c549a782e0e7990bed8ce3868d2371");
    expect(hashBytes(new Uint8Array(100000))).toBe("9192c25b734fcbadbe32dadc28089c60db0e39f90cc20ce2e5733f57261acc0c");
  });

  it("should hash the bytes it is given and nothing else of the buffer they are in", () => {
    const buffer = toBytes("xxabcxx");

    expect(hashBytes(buffer.subarray(2, 5))).toBe(hashBytes(toBytes("abc")));
    expect(hashBytes(buffer.subarray(7))).toBe(hashBytes(toBytes("")));
  });

  it("should give another hash for bytes that differ in one bit, and for a byte more", () => {
    const hash = hashBytes(Uint8Array.from([1, 2, 3]));

    expect(hashBytes(Uint8Array.from([1, 2, 2]))).not.toBe(hash);
    expect(hashBytes(Uint8Array.from([1, 2, 3, 0]))).not.toBe(hash);
    expect(hashBytes(Uint8Array.from([1, 2, 3]))).toBe(hash);
  });

  it("should write the hash as 64 hexadecimal digits in small letters", () => {
    expect(hashBytes(toBytes("The game's own files"))).toMatch(/^[0-9a-f]{64}$/);
  });

  it("should change nothing of the bytes it is given", () => {
    const bytes = Uint8Array.from({ length: 200 }, (_, index) => index);
    const copy = bytes.slice();

    hashBytes(bytes);

    expect(bytes).toEqual(copy);
  });
});
