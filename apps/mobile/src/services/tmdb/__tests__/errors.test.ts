import { describe, expect, test } from "bun:test";
import { isTmdbKeyError } from "@/services/tmdb/errors";

describe("isTmdbKeyError", () => {
  test("matches the missing key message", () => {
    expect(
      isTmdbKeyError("TMDB API key is missing. Enter it in Settings."),
    ).toBe(true);
  });

  test("matches a 401 response from TMDB", () => {
    expect(
      isTmdbKeyError(
        'TMDB request failed (401): {"status_code":7,"status_message":"Invalid API key: You must be granted a valid key.","success":false}',
      ),
    ).toBe(true);
  });

  test("ignores other request failures", () => {
    expect(isTmdbKeyError("TMDB request failed (500): server error")).toBe(
      false,
    );
    expect(isTmdbKeyError(undefined)).toBe(false);
  });
});
