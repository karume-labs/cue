import { describe, expect, test } from "bun:test";
import {
  hasYear,
  isDescriptiveQuery,
  isNeutralQuery,
  isShortQuery,
  likeTarget,
  meaningfulTokens,
} from "@/features/advanced-search/query";

describe("neutral queries", () => {
  test("words about the app are neutral", () => {
    expect(isNeutralQuery("episode")).toBe(true);
    expect(isNeutralQuery("season 2")).toBe(true);
    expect(isNeutralQuery("categories")).toBe(true);
    expect(isNeutralQuery("actor")).toBe(true);
    expect(isNeutralQuery("")).toBe(true);
  });

  test("a story word is not neutral", () => {
    expect(isNeutralQuery("pirate")).toBe(false);
    expect(isNeutralQuery("funny cop show")).toBe(false);
  });

  test("meaningful tokens drop the neutral ones", () => {
    expect(meaningfulTokens("a funny cop show")).toEqual(["funny", "cop"]);
  });
});

describe("query routing", () => {
  test("one or two words are short queries", () => {
    expect(isShortQuery("jojo")).toBe(true);
    expect(isShortQuery("the office")).toBe(true);
    expect(isShortQuery("a show about pirates")).toBe(false);
  });

  test("a description is descriptive", () => {
    expect(isDescriptiveQuery("anime where the hero is a pirate")).toBe(true);
    expect(isDescriptiveQuery("funny cop show")).toBe(true);
  });

  test("neutral words never reach the model", () => {
    expect(isDescriptiveQuery("episode category title")).toBe(false);
  });
});

describe("something like X", () => {
  test("the named title is extracted", () => {
    expect(likeTarget("something like the office")).toBe("the office");
    expect(likeTarget("shows like breaking bad")).toBe("breaking bad");
  });

  test("a plain query has no target", () => {
    expect(likeTarget("the office")).toBeNull();
  });
});

describe("hasYear", () => {
  test("finds a year", () => {
    expect(hasYear("dune 2021")).toBe(true);
    expect(hasYear("dune")).toBe(false);
  });
});
