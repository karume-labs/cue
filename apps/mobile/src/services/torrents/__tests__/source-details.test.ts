import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { fetchSourceDetails } from "@/services/torrents/source-details";
import type { MovieTorrent } from "@/types/movie";

const torrent = (overrides: Partial<MovieTorrent> = {}): MovieTorrent => ({
  url: "",
  hash: "a".repeat(40),
  quality: "1080p",
  type: "video",
  seeds: 10,
  peers: 2,
  size: "",
  size_bytes: 0,
  date_uploaded: "",
  date_uploaded_unix: 100,
  ...overrides,
});

const jsonResponse = (body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

const htmlResponse = (body: string): Response =>
  new Response(body, {
    status: 200,
    headers: { "Content-Type": "text/html" },
  });

const originalFetch = globalThis.fetch;
let requested: string[] = [];
let respond: (url: string) => Response;

beforeEach(() => {
  requested = [];
  respond = () => new Response("unexpected", { status: 500 });
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    requested.push(url);
    return respond(url);
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("TPB source details", () => {
  test("decode the description and override listing metadata", async () => {
    respond = () =>
      jsonResponse({
        descr:
          "Line one<br/>Line &amp; two <b>bold</b> &quot;quoted&quot; &#39;x&#39; &lt;tag&gt; &nbsp; end  spaces",
        num_files: "4",
        username: "uploader",
        status: "trusted",
        added: "1700000000",
      });
    const details = await fetchSourceDetails(
      torrent({
        source: "tpb",
        sourceId: "5747716",
        comments: 3,
        fileCount: 1,
        uploader: "listing-user",
        downloads: 120,
      }),
    );
    expect(requested).toEqual(["https://apibay.org/t.php?id=5747716"]);
    expect(details).toMatchObject({
      notes: "Line one\nLine & two bold \"quoted\" 'x' <tag> end spaces",
      fileCount: 4,
      uploader: "uploader",
      trusted: true,
      addedAt: 1_700_000_000,
      commentCount: 3,
      downloads: 120,
      comments: [],
    });
  });

  test("keep listing facts when the response has no useful values", async () => {
    respond = () =>
      jsonResponse({
        descr: "",
        num_files: "0",
        username: "No_Username",
        status: "member",
        added: "0",
      });
    const details = await fetchSourceDetails(
      torrent({
        source: "tpb",
        sourceId: "7",
        fileCount: 2,
        uploader: "listing-user",
        trusted: false,
        date_uploaded_unix: 123,
      }),
    );
    expect(details).toMatchObject({
      notes: undefined,
      fileCount: 2,
      uploader: "listing-user",
      trusted: false,
      addedAt: 123,
    });
  });

  test("a non-OK response keeps the listing metadata", async () => {
    respond = () => new Response("Too many requests", { status: 429 });
    const base = torrent({
      source: "tpb",
      sourceId: "9",
      uploader: "listing-user",
    });
    const details = await fetchSourceDetails(base);
    expect(details).toEqual({
      comments: [],
      commentCount: undefined,
      fileCount: undefined,
      uploader: "listing-user",
      trusted: undefined,
      downloads: undefined,
      addedAt: 100,
    });
  });
});

describe("Nyaa source details", () => {
  const page = `
    <h3>Comments - 2</h3>
    <div class="panel panel-default comment-panel" id="com-1">
      <a class="text-default" href="/user/ethan2awesome">ethan2awesome</a>
      <div class="comment-content">
        Great release!<br/>Check [this link](https://example.com) and ![](https://example.com/a.jpg)
      </div>
    </div>
    <div class="panel panel-default comment-panel" id="com-2">
      <a class="text-default" href="/user/other">other_user</a>
      <div class="comment-content"><img src="x.png" /> Thanks &amp; bye</div>
    </div>
  `;

  test("parse authors, links, images and the comment count", async () => {
    respond = () => htmlResponse(page);
    const details = await fetchSourceDetails(
      torrent({
        source: "nyaa",
        sourceId: "2202755",
        fileCount: 6,
        uploader: "trusted-group",
        trusted: true,
        downloads: 42,
        date_uploaded_unix: 456,
      }),
    );
    expect(requested).toEqual(["https://nyaa.si/view/2202755"]);
    expect(details).toMatchObject({
      comments: [
        {
          author: "ethan2awesome",
          text: "Great release!\nCheck this link and [image]",
        },
        { author: "other_user", text: "[image] Thanks & bye" },
      ],
      commentCount: 2,
      fileCount: 6,
      uploader: "trusted-group",
      trusted: true,
      downloads: 42,
      addedAt: 456,
    });
  });

  test("keep the heading count and allow a comment without an author", async () => {
    respond = () =>
      htmlResponse(`
        <h3>Comments - 9</h3>
        <div class="panel panel-default comment-panel">
          <div class="comment-content">Only text</div>
        </div>
      `);
    const details = await fetchSourceDetails(
      torrent({ source: "nyaa", sourceId: "1", comments: 1 }),
    );
    expect(details.comments).toEqual([
      { author: undefined, text: "Only text" },
    ]);
    expect(details.commentCount).toBe(9);
  });

  test("a failed request keeps the listing metadata", async () => {
    respond = () => {
      throw new Error("offline");
    };
    const details = await fetchSourceDetails(
      torrent({
        source: "nyaa",
        sourceId: "1",
        comments: 2,
        fileCount: 3,
        trusted: true,
      }),
    );
    expect(details).toMatchObject({
      comments: [],
      commentCount: 2,
      fileCount: 3,
      trusted: true,
    });
  });
});
