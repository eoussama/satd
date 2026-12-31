import { afterEach, describe, expect, it, vi } from "vitest";

import { EStorageArea } from "../enums/storage-area.enum.ts";
import { listStorage, readStorage, removeStorage, writeStorage } from "./storage.helper.ts";



describe("the storage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  describe("reading", () => {
    it("should hand what was kept to the function, and return what it makes of it", () => {
      localStorage.setItem("key", JSON.stringify({ width: 300 }));

      const read = vi.fn((value: unknown) => ({ seen: value }));

      expect(readStorage("key", read)).toEqual({ seen: { width: 300 } });
      expect(read).toHaveBeenCalledExactlyOnceWith({ width: 300 });
    });

    it("should hand null to the function when nothing is kept under the key", () => {
      const read = vi.fn(() => "defaults");

      expect(readStorage("missing", read)).toBe("defaults");
      expect(read).toHaveBeenCalledExactlyOnceWith(null);
    });

    it("should hand null to the function when what is kept is not JSON", () => {
      localStorage.setItem("key", "{ width: 300");

      const read = vi.fn(() => "defaults");

      expect(readStorage("key", read)).toBe("defaults");
      expect(read).toHaveBeenCalledExactlyOnceWith(null);
    });

    it("should hand null to the function when the browser refuses to read", () => {
      localStorage.setItem("key", JSON.stringify({ width: 300 }));

      vi.stubGlobal("localStorage", {
        getItem: () => {
          throw new DOMException("The operation is insecure.", "SecurityError");
        },
      });

      const read = vi.fn(() => "defaults");

      expect(readStorage("key", read)).toBe("defaults");
      expect(read).toHaveBeenCalledExactlyOnceWith(null);
    });

    it("should hand null to the function when the browser has no storage at all", () => {
      vi.stubGlobal("localStorage", undefined);

      expect(readStorage("key", value => value)).toBeNull();
    });

    it("should hand values that are kept as they are, false and 0 included", () => {
      localStorage.setItem("no", "false");
      localStorage.setItem("zero", "0");

      expect(readStorage("no", value => value)).toBe(false);
      expect(readStorage("zero", value => value)).toBe(0);
    });
  });

  describe("writing", () => {
    it("should keep a value as JSON, and tell that it did", () => {
      expect(writeStorage("key", { width: 300, collapsed: false })).toBe(true);
      expect(localStorage.getItem("key")).toBe("{\"width\":300,\"collapsed\":false}");
    });

    it("should keep a value in place of the one that was there", () => {
      writeStorage("key", 1);
      writeStorage("key", 2);

      expect(readStorage("key", value => value)).toBe(2);
    });

    it("should tell that nothing was kept when the browser has no room left", () => {
      vi.stubGlobal("localStorage", {
        setItem: () => {
          throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
        },
      });

      expect(writeStorage("key", 1)).toBe(false);
    });

    it("should tell that nothing was kept when the value is not one JSON can write", () => {
      const loop: Record<string, unknown> = {};

      loop.self = loop;

      expect(writeStorage("key", loop)).toBe(false);
      expect(localStorage.getItem("key")).toBeNull();
    });
  });

  describe("taking out", () => {
    it("should take out what the browser keeps under the key, and leave the rest", () => {
      writeStorage("key", 1);
      writeStorage("other", 2);
      removeStorage("key");

      expect(localStorage.getItem("key")).toBeNull();
      expect(readStorage("other", value => value)).toBe(2);
    });

    it("should fail at nothing for a key the browser keeps nothing under, nor in a browser that refuses", () => {
      expect(() => removeStorage("missing")).not.toThrow();

      vi.stubGlobal("localStorage", {
        removeItem: () => {
          throw new DOMException("The operation is insecure.", "SecurityError");
        },
      });

      expect(() => removeStorage("key")).not.toThrow();
    });
  });

  describe("of one window", () => {
    it("should be apart from what is kept for all of them", () => {
      writeStorage("key", "all");
      writeStorage("key", "one", EStorageArea.WINDOW);

      expect(readStorage("key", value => value)).toBe("all");
      expect(readStorage("key", value => value, EStorageArea.WINDOW)).toBe("one");
      expect(sessionStorage.getItem("key")).toBe("\"one\"");

      removeStorage("key", EStorageArea.WINDOW);

      expect(readStorage("key", value => value, EStorageArea.WINDOW)).toBeNull();
      expect(readStorage("key", value => value)).toBe("all");
    });
  });

  describe("listing", () => {
    it("should list the keys that start as asked", () => {
      writeStorage("a.1", 1);
      writeStorage("a.2", 2);
      writeStorage("b.1", 3);

      expect(listStorage("a.").toSorted()).toEqual(["a.1", "a.2"]);
    });

    it("should list nothing in a browser that keeps nothing", () => {
      vi.stubGlobal("localStorage", undefined);

      expect(listStorage("a.")).toEqual([]);
    });
  });
});
