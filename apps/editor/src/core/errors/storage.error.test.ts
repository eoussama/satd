import { describe, expect, it } from "vitest";

import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { StorageError, toStorageError } from "./storage.error.ts";



describe("an error of the browser's storage", () => {
  it("should say why the browser did not keep what it was asked to", () => {
    const error = new StorageError(EStorageFailure.FULL);

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("StorageError");
    expect(error.failure).toBe(EStorageFailure.FULL);
    expect(error.message).toBe("The storage of this browser is full. Make room under Game files in the settings.");
  });

  it("should add what the browser said of it, when it said anything", () => {
    expect(new StorageError(EStorageFailure.FAILED, "The transaction was aborted.").message).toBe("The storage of this browser failed. The transaction was aborted.");
    expect(new StorageError(EStorageFailure.UNREADABLE, "version: expected 1").message).toBe("What this browser kept cannot be read. version: expected 1");
  });

  it("should have a message for each failure", () => {
    for (const failure of Object.values(EStorageFailure)) {
      expect(new StorageError(failure).message).not.toBe("");
    }
  });

  describe("made of what the browser threw", () => {
    it("should keep a storage error as it is", () => {
      const error = new StorageError(EStorageFailure.UNAVAILABLE);

      expect(toStorageError(error, EStorageFailure.FAILED)).toBe(error);
    });

    it("should tell a storage with no room left, whatever the browser calls it", () => {
      expect(toStorageError(new DOMException("The quota has been exceeded.", "QuotaExceededError")).failure).toBe(EStorageFailure.FULL);
      expect(toStorageError(new DOMException("Quota reached.", "NS_ERROR_DOM_QUOTA_REACHED"), EStorageFailure.UNAVAILABLE).failure).toBe(EStorageFailure.FULL);
    });

    it("should take any other error for the failure it is given, and keep what it says", () => {
      const error = toStorageError(new DOMException("The operation is insecure.", "SecurityError"), EStorageFailure.UNAVAILABLE);

      expect(error.failure).toBe(EStorageFailure.UNAVAILABLE);
      expect(error.message).toContain("The operation is insecure.");
    });

    it("should take an error for a plain failure unless told", () => {
      expect(toStorageError(new Error("Boom")).failure).toBe(EStorageFailure.FAILED);
    });

    it("should make an error of nothing at all, which is what a request that failed without saying why reports", () => {
      expect(toStorageError(null).message).toBe("The storage of this browser failed.");
      expect(toStorageError(undefined, EStorageFailure.UNAVAILABLE).failure).toBe(EStorageFailure.UNAVAILABLE);
    });
  });
});
