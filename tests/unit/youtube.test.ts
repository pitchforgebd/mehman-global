import { describe, expect, it } from "vitest";

import { extractYouTubeId, parseYouTubeId, youtubeEmbedUrl, youtubeThumbnail } from "@/lib/youtube";

const ID = "dQw4w9WgXcQ";

describe("parseYouTubeId", () => {
  it.each([
    ID,
    `https://www.youtube.com/watch?v=${ID}`,
    `https://www.youtube.com/watch?v=${ID}&t=42s&list=PL1`,
    `youtube.com/watch?v=${ID}`,
    `https://m.youtube.com/watch?v=${ID}`,
    `https://youtu.be/${ID}`,
    `https://youtu.be/${ID}?si=abc`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/embed/${ID}`,
    `https://www.youtube-nocookie.com/embed/${ID}?start=3`,
    `https://www.youtube.com/live/${ID}?feature=share`,
    `  ${ID}  `,
  ])("reads the id out of %s", (input) => {
    expect(parseYouTubeId(input)).toBe(ID);
  });

  it.each([
    "",
    "not a link",
    "https://vimeo.com/123456789",
    `https://youtube.com.evil.example/watch?v=${ID}`,
    `https://evil.example/?v=${ID}`,
    "https://www.youtube.com/watch?v=short",
    "https://www.youtube.com/channel/UC1234567890abcdefghij",
    `https://www.youtube.com/embed/${ID}x`,
  ])("rejects %s", (input) => {
    expect(parseYouTubeId(input)).toBeNull();
  });
});

describe("extractYouTubeId", () => {
  it("keeps half-typed input instead of discarding it", () => {
    expect(extractYouTubeId("https://www.youtu")).toBe("https://www.youtu");
  });

  it("returns the id once the link is complete", () => {
    expect(extractYouTubeId(`https://youtu.be/${ID}`)).toBe(ID);
  });
});

describe("urls", () => {
  it("builds the nocookie embed and the ytimg thumbnail", () => {
    expect(youtubeEmbedUrl(ID)).toBe(`https://www.youtube-nocookie.com/embed/${ID}`);
    expect(youtubeEmbedUrl(ID, { autoplay: true })).toBe(
      `https://www.youtube-nocookie.com/embed/${ID}?autoplay=1`,
    );
    expect(youtubeThumbnail(ID)).toBe(`https://i.ytimg.com/vi/${ID}/hqdefault.jpg`);
  });
});
